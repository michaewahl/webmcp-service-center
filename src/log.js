import { describeCall } from "./describe.js";

// The activity panel. Everything an agent sends is written as text, never as HTML.

function line(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

// The exact call, for anyone who wants to see what went over the wire.
function callDetails({ name, input, result }, isOpen) {
  const details = document.createElement("details");
  details.open = isOpen;
  details.append(
    line("summary", "name", name),
    line("pre", "input", `in  ${JSON.stringify(input)}`),
  );
  if (result) details.append(line("pre", "result", `out ${JSON.stringify(result)}`));
  return details;
}

export function createLog(list, emptyMessage, serviceName) {
  const rows = new Map();

  return function showCall(call) {
    const { id, name, status } = call;
    emptyMessage.hidden = true;
    let row = rows.get(id);
    if (!row) {
      row = document.createElement("li");
      rows.set(id, row);
      list.prepend(row);
    }
    row.className = status;

    const heading = document.createElement("div");
    heading.className = "call";
    const waiting = status === "running" && name === "book_appointment";
    heading.append(
      line("span", "what", describeCall(call, serviceName)),
      line("span", "status", waiting ? "waiting for you" : status),
    );

    const wasOpen = row.querySelector("details")?.open ?? false;
    row.replaceChildren(heading, callDetails(call, wasOpen));
  };
}
