// The activity panel. Everything an agent sends is written as text, never as HTML.

function line(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

export function createLog(list, emptyMessage) {
  const rows = new Map();

  return function showCall({ id, name, input, status, result }) {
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
    heading.append(line("span", "name", name), line("span", "status", waiting ? "waiting for you" : status));

    row.replaceChildren(heading, line("pre", "input", `in  ${JSON.stringify(input)}`));
    if (result) row.append(line("pre", "result", `out ${JSON.stringify(result)}`));
  };
}
