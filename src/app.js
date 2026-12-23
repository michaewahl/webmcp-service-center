import { formatDate, formatTime } from "./describe.js";
import { createLog } from "./log.js";
import { runScriptedAgent } from "./scripted-agent.js";
import { createShop, ShopError } from "./shop.js";
import { registerTools } from "./tools.js";

const $ = (id) => document.getElementById(id);
const form = $("booking");
const field = form.elements;

// Local date as YYYY-MM-DD, which is how Swedish writes dates.
const localDate = (date) => date.toLocaleDateString("sv-SE");
const shop = createShop({ today: () => localDate(new Date()) });

function nextOpenDate() {
  const date = new Date();
  do date.setDate(date.getDate() + 1); while (date.getDay() === 0);
  return localDate(date);
}

function setBookingStatus(message, isError = false) {
  $("booking-status").textContent = message;
  $("booking-status").classList.toggle("error", isError);
}

// Runs a shop action for the person at the page and shows any mistake in place.
function attempt(action, onMistake) {
  try {
    return action();
  } catch (error) {
    if (!(error instanceof ShopError)) throw error;
    onMistake(error.message);
    return null;
  }
}

function serviceRow(service) {
  const row = document.createElement("li");
  const name = document.createElement("strong");
  name.textContent = service.name;
  const choose = document.createElement("button");
  choose.type = "button";
  choose.textContent = "Choose";
  choose.setAttribute("aria-label", `Choose ${service.name}`);
  choose.addEventListener("click", () => {
    field.serviceId.value = service.id;
    refreshTimes();
    field.date.focus();
  });
  const about = document.createElement("p");
  about.textContent = service.description;
  const cost = document.createElement("p");
  cost.className = "cost";
  cost.textContent = `$${service.price}, ${service.minutes} min`;
  row.append(name, choose, about, cost);
  return row;
}

function showServices(services, query) {
  $("query").value = query;
  $("search-status").textContent = query ? `${services.length} found for "${query}"` : "";
  $("services").replaceChildren(...services.map(serviceRow));
}

function showTimes(slots, selected) {
  $("times").replaceChildren(...slots.map((time) => {
    const label = document.createElement("label");
    const radio = document.createElement("input");
    Object.assign(radio, { type: "radio", name: "time", value: time, checked: time === selected });
    label.append(radio, formatTime(time));
    return label;
  }));
}

function refreshTimes(selected) {
  showTimes([]);
  setBookingStatus("");
  const availability = attempt(
    () => shop.checkAvailability({ serviceId: field.serviceId.value, date: field.date.value }),
    (message) => setBookingStatus(message, true),
  );
  if (!availability) return;
  showTimes(availability.slots, selected);
  if (!availability.slots.length) setBookingStatus("No open times that day.");
}

function showAvailability({ serviceId, date }) {
  field.serviceId.value = serviceId;
  field.date.value = date;
  refreshTimes();
}

function appointmentRow({ service, date, time, name, vehicle }) {
  const row = document.createElement("li");
  const title = document.createElement("strong");
  title.textContent = service;
  const when = document.createElement("p");
  when.textContent = `${formatDate(date)} at ${formatTime(time)}`;
  const who = document.createElement("p");
  who.textContent = `${name}, ${vehicle}`;
  row.append(title, when, who);
  return row;
}

function showAppointments() {
  $("appointments").replaceChildren(...shop.bookings().reverse().map(appointmentRow));
  $("booked").hidden = false;
}

// Set while an agent's request waits for the person.
let answerAgent = null;

function labelRunButton() {
  const isRunning = !$("stop-script").hidden;
  const runningLabel = answerAgent ? "Waiting for you" : "Agent running";
  $("run-script").textContent = isRunning ? runningLabel : "Run scripted agent";
  $("run-script").classList.toggle("waiting", isRunning && Boolean(answerAgent));
}

function setWaiting(isWaiting) {
  form.classList.toggle("waiting", isWaiting);
  $("request-notice").hidden = !isWaiting;
  $("booking-actions").hidden = isWaiting;
  labelRunButton();
}

function requestBooking(request, { signal }) {
  return new Promise((resolve, reject) => {
    const settle = (finish, value) => {
      signal?.removeEventListener("abort", onAbort);
      answerAgent = null;
      setWaiting(false);
      finish(value);
    };
    const onAbort = () => {
      settle(reject, signal.reason);
      setBookingStatus("The agent withdrew its request. Nothing was booked.");
    };
    signal?.addEventListener("abort", onAbort);
    answerAgent = (booking) => settle(resolve, booking);

    showAvailability(request);
    refreshTimes(request.time);
    field.name.value = request.name;
    field.vehicle.value = request.vehicle;
    setWaiting(true);
    $("request-notice").focus();
  });
}

$("search").addEventListener("submit", (event) => {
  event.preventDefault();
  const query = $("query").value.trim();
  showServices(query ? shop.searchServices({ query }) : shop.services(), query);
});

field.serviceId.addEventListener("change", () => refreshTimes());
field.date.addEventListener("change", () => refreshTimes());

// The only place that books, for people and agents alike.
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const booking = attempt(
    () => shop.book(Object.fromEntries(new FormData(form))),
    (message) => {
      setBookingStatus(message, true);
      if (answerAgent) $("booking-status").focus();
    },
  );
  if (!booking) return;
  refreshTimes();
  showAppointments();
  const when = `${formatDate(booking.date)} at ${formatTime(booking.time)}`;
  setBookingStatus(`Booked: ${booking.service}, ${when}, for ${booking.name}.`);
  if (!answerAgent) return;
  answerAgent(booking);
  $("booking-status").focus();
});

$("decline").addEventListener("click", () => {
  answerAgent?.(null);
  setBookingStatus("Declined. Nothing was booked.");
  $("booking-status").focus();
});

async function runScript(modelContext) {
  const controller = new AbortController();
  const stop = () => controller.abort();
  $("run-script").disabled = true;
  $("stop-script").hidden = false;
  labelRunButton();
  $("stop-script").addEventListener("click", stop);
  try {
    await runScriptedAgent({ modelContext, date: nextOpenDate(), signal: controller.signal });
  } catch (error) {
    // Stopping the script rejects whatever it was waiting on, which is expected.
    if (controller.signal.aborted) return;
    console.error(error);
    $("support").textContent = "The scripted agent hit an error and stopped. See the console.";
  } finally {
    $("stop-script").removeEventListener("click", stop);
    $("stop-script").hidden = true;
    $("run-script").disabled = false;
    labelRunButton();
  }
}

const serviceName = (id) => shop.services().find((service) => service.id === id)?.name;

async function connectAgents() {
  const { modelContext } = document;
  if (!modelContext) {
    $("support").textContent = "WebMCP is off in this browser, so agents can't use the tools here. You can still book by hand.";
    $("agent-controls").hidden = true;
    $("log-empty").hidden = true;
    $("preview").hidden = false;
    return;
  }
  await registerTools({
    modelContext,
    shop,
    page: { showServices, showAvailability, requestBooking },
    onCall: createLog($("log"), $("log-empty"), serviceName),
  });
  $("support").textContent = "WebMCP is on. Three tools are registered on this page.";
  $("run-script").disabled = false;
  $("run-script").addEventListener("click", () => runScript(modelContext));
}

field.serviceId.append(...shop.services().map(({ id, name }) => new Option(name, id)));
field.date.value = nextOpenDate();
showServices(shop.services(), "");
refreshTimes();
connectAgents().catch((error) => {
  console.error(error);
  $("support").textContent = "WebMCP is on, but the tools could not be registered. See the console.";
});
