// Plays the part of an agent, using the same browser calls a page-based agent would.
// Tool names and inputs are fixed; there is no model behind this.

function pause(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    }, { once: true });
  });
}

export async function runScriptedAgent({ modelContext, date, signal, pauseMs = 900 }) {
  const tools = await modelContext.getTools();
  // Chrome returns a tool's object result as a JSON string.
  const call = async (name, input) =>
    JSON.parse(await modelContext.executeTool(tools.find((tool) => tool.name === name), input, { signal }));

  const { services } = await call("search_services", { query: "squeaky brakes" });
  await pause(pauseMs, signal);
  const serviceId = services[0].id;
  const { slots } = await call("check_availability", { serviceId, date });
  if (!slots.length) return;
  await pause(pauseMs, signal);
  await call("book_appointment", {
    serviceId, date, time: slots[0], name: "Sam Rivera", vehicle: "2019 hatchback",
  });
}
