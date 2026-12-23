import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { createShop } from "../src/shop.js";
import { registerTools } from "../src/tools.js";

// 2026-03-02 is a Monday.
const TODAY = "2026-03-02";
const TUESDAY = "2026-03-03";
const SUNDAY = "2026-03-08";

let shop, tools, calls, person, shownAvailability;

// Stands in for the page. `person` is whoever is looking at the form.
function createFakePage() {
  return {
    showServices() {},
    showAvailability: (availability) => shownAvailability.push(availability),
    requestBooking: (request, { signal }) =>
      new Promise((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason));
        person = {
          request,
          confirm: (edits = {}) => resolve(shop.book({ ...request, ...edits })),
          decline: () => resolve(null),
        };
      }),
  };
}

const run = (name, input, options = {}) => tools.get(name).execute(input, options);
const openTime = () => shop.checkAvailability({ serviceId: "brakes", date: TUESDAY }).slots[0];
const request = (overrides = {}) => ({
  serviceId: "brakes",
  date: TUESDAY,
  time: openTime(),
  name: "Sam Rivera",
  vehicle: "2019 hatchback",
  ...overrides,
});

beforeEach(async () => {
  shop = createShop({ today: () => TODAY });
  tools = new Map();
  calls = [];
  person = null;
  shownAvailability = [];
  const modelContext = { registerTool: async (tool) => tools.set(tool.name, tool) };
  await registerTools({
    modelContext,
    shop,
    page: createFakePage(),
    onCall: (call) => calls.push(call),
  });
});

test("tells agents which tools are safe and which one has consequences", () => {
  const hints = Object.fromEntries([...tools].map(([name, tool]) => [name, tool.annotations]));
  assert.deepEqual(hints, {
    search_services: { readOnlyHint: true },
    check_availability: { readOnlyHint: true },
    book_appointment: { readOnlyHint: false, consequentialHint: true },
  });
});

test("an agent can go from a symptom to a confirmed booking", async () => {
  const found = await run("search_services", { query: "squeaky brakes" });
  assert.equal(found.services[0].id, "brakes");

  const { slots } = await run("check_availability", { serviceId: "brakes", date: TUESDAY });
  const pending = run("book_appointment", request({ time: slots[0] }));
  assert.deepEqual(shop.bookings(), []);

  person.confirm();
  const result = await pending;
  assert.equal(result.status, "confirmed");
  assert.equal(shop.bookings().length, 1);

  const after = await run("check_availability", { serviceId: "brakes", date: TUESDAY });
  assert.ok(!after.slots.includes(slots[0]));
});

test("reports what the person booked when they edit the form first", async () => {
  const pending = run("book_appointment", request());
  person.confirm({ vehicle: "2021 pickup" });
  assert.equal((await pending).booking.vehicle, "2021 pickup");
});

test("books nothing when the person declines", async () => {
  const pending = run("book_appointment", request());
  person.decline();
  assert.equal((await pending).status, "declined");
  assert.deepEqual(shop.bookings(), []);
});

test("books nothing when the agent cancels, and accepts a new request afterwards", async () => {
  const controller = new AbortController();
  const pending = run("book_appointment", request(), { signal: controller.signal });
  controller.abort();
  assert.equal((await pending).status, "cancelled");
  assert.deepEqual(shop.bookings(), []);

  const retry = run("book_appointment", request());
  person.confirm();
  assert.equal((await retry).status, "confirmed");
});

test("does not ask the person when the agent has already cancelled", async () => {
  const result = await run("book_appointment", request(), { signal: AbortSignal.abort() });
  assert.equal(result.status, "cancelled");
  assert.equal(person, null);
});

test("refuses a second request while one is waiting for the person", async () => {
  const first = run("book_appointment", request());
  const second = await run("book_appointment", request({ name: "Someone Else" }));
  assert.match(second.error, /already waiting/);
  assert.equal(person.request.name, "Sam Rivera");
  person.decline();
  await first;
});

test("leaves the form alone when an agent checks times while the person is deciding", async () => {
  const pending = run("book_appointment", request());
  const { slots } = await run("check_availability", { serviceId: "oil-change", date: TUESDAY });
  assert.ok(slots.length > 0);
  assert.deepEqual(shownAvailability, []);
  person.decline();
  await pending;
});

for (const [problem, overrides, message] of [
  ["an unknown service", { serviceId: "teleport" }, /Unknown service/],
  ["an inherited property name as a service", { serviceId: "__proto__" }, /Unknown service/],
  ["a date in the past", { date: "2026-03-01" }, /past/],
  ["a date that does not exist", { date: "2026-02-30" }, /YYYY-MM-DD/],
  ["a date in the wrong format", { date: "next Tuesday" }, /YYYY-MM-DD/],
  ["a day the shop is closed", { date: SUNDAY }, /closed/],
  ["a date too far ahead", { date: "2027-03-02" }, /60 days/],
  ["a time that is not open", { time: "03:00" }, /not open/],
  ["a blank name", { name: "   " }, /name/],
  ["a name that is not text", { name: { first: "Sam" } }, /name/],
  ["an oversized vehicle", { vehicle: "x".repeat(81) }, /vehicle/],
]) {
  test(`rejects ${problem} without bothering the person`, async () => {
    const result = await run("book_appointment", request(overrides));
    assert.match(result.error, message);
    assert.equal(person, null);
    assert.deepEqual(shop.bookings(), []);
  });
}

test("rejects a slot that was taken while the form was open", () => {
  const taken = request();
  shop.book(taken);
  assert.throws(() => shop.book(taken), /not open/);
});

test("handles missing input instead of crashing", async () => {
  assert.match((await run("search_services", undefined)).error, /query/);
  assert.match((await run("check_availability", {})).error, /Unknown service/);
});

test("logs each call as running, then with its outcome", async () => {
  await run("check_availability", { serviceId: "brakes", date: SUNDAY });
  assert.deepEqual(
    calls.map(({ id, name, status }) => ({ id, name, status })),
    [
      { id: 1, name: "check_availability", status: "running" },
      { id: 1, name: "check_availability", status: "error" },
    ],
  );
});
