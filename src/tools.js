import { ShopError } from "./shop.js";

const SERVICE_ID = { type: "string", description: "Service id from search_services, for example brakes." };
const DATE = { type: "string", description: "Date as YYYY-MM-DD. Closed on Sundays." };

function objectSchema(properties) {
  return { type: "object", properties, required: Object.keys(properties) };
}

function createTools({ shop, page }) {
  let waitingForPerson = false;

  return [
    {
      name: "search_services",
      description: "Search the shop's services by name or symptom. Returns ids, prices in US dollars and durations. Shows the matches on the page.",
      inputSchema: objectSchema({
        query: { type: "string", description: "A service or symptom, for example squeaky brakes." },
      }),
      annotations: { readOnlyHint: true },
      async execute(input) {
        const services = shop.searchServices(input);
        page.showServices(services, input.query);
        return { services: services.map(({ id, name, price, minutes }) => ({ id, name, price, minutes })) };
      },
    },
    {
      name: "check_availability",
      description: "List the open appointment times for a service on one date. Shows them on the page.",
      inputSchema: objectSchema({ serviceId: SERVICE_ID, date: DATE }),
      annotations: { readOnlyHint: true },
      async execute(input) {
        const availability = shop.checkAvailability(input);
        // Showing times resets the form, so never do it under a person who is deciding.
        if (!waitingForPerson) page.showAvailability(availability);
        return availability;
      },
    },
    {
      name: "book_appointment",
      description: "Fill in the booking form and wait for the person to confirm it on the page. Nothing is booked until they do. They may edit or decline it.",
      inputSchema: objectSchema({
        serviceId: SERVICE_ID,
        date: DATE,
        time: { type: "string", description: "An open time from check_availability, as HH:MM." },
        name: { type: "string", description: "The customer's name. Ask for it; do not invent one." },
        vehicle: { type: "string", description: "Year and model, for example 2019 hatchback." },
      }),
      annotations: { readOnlyHint: false, consequentialHint: true },
      async execute(input, { signal } = {}) {
        if (waitingForPerson) throw new ShopError("A booking is already waiting for the person to confirm.");
        const request = shop.validateBooking(input);
        if (signal?.aborted) return { status: "cancelled" };

        waitingForPerson = true;
        try {
          const booking = await page.requestBooking(request, { signal });
          return booking ? { status: "confirmed", booking } : { status: "declined" };
        } catch (error) {
          if (signal?.aborted) return { status: "cancelled" };
          throw error;
        } finally {
          waitingForPerson = false;
        }
      },
    },
  ];
}

// Reports every call to onCall, and turns mistakes the agent can fix into results it can read.
function withCallLog(tool, onCall, nextId) {
  return {
    ...tool,
    async execute(input = {}, options) {
      const call = { id: nextId(), name: tool.name, input };
      onCall({ ...call, status: "running" });
      try {
        const result = await tool.execute(input, options);
        onCall({ ...call, status: result.status ?? "done", result });
        return result;
      } catch (error) {
        const known = error instanceof ShopError;
        const result = { error: known ? error.message : "The tool failed unexpectedly." };
        onCall({ ...call, status: "error", result });
        if (!known) throw error;
        return result;
      }
    },
  };
}

export async function registerTools({ modelContext, shop, page, onCall }) {
  let lastId = 0;
  const nextId = () => ++lastId;
  for (const tool of createTools({ shop, page })) {
    await modelContext.registerTool(withCallLog(tool, onCall, nextId));
  }
}
