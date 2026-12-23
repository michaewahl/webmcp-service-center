// The shop's rules. The page and the WebMCP tools both go through here.

const SERVICES = [
  { id: "oil-change", name: "Oil and filter change", minutes: 45, price: 79, keywords: "oil filter maintenance", description: "Fresh synthetic oil, new filter and a fluid top-up." },
  { id: "brakes", name: "Brake inspection and pads", minutes: 120, price: 289, keywords: "brakes squeak squeaky squeal grinding noise stopping pedal", description: "Measure rotors, replace the front pads and road test." },
  { id: "battery", name: "Battery and charging test", minutes: 30, price: 45, keywords: "battery dead start starting click alternator", description: "Load test the battery and check the alternator output." },
  { id: "tires", name: "Tire rotation and balance", minutes: 60, price: 69, keywords: "tires tyres wheel vibration shake wobble wear", description: "Rotate, balance and set the pressure on all four." },
  { id: "diagnostics", name: "Warning light diagnosis", minutes: 60, price: 129, keywords: "check engine warning light code scan dashboard", description: "Read the fault codes and find the cause, not just the code." },
  { id: "cooling", name: "Cooling and A/C service", minutes: 90, price: 159, keywords: "coolant overheating hot air conditioning ac cold radiator leak", description: "Pressure test the cooling system and check the A/C charge." },
];

const TIMES = ["08:00", "09:30", "11:00", "13:00", "14:30", "16:00"];
const DAYS_AHEAD = 60;
const DAY_MS = 86_400_000;

// A mistake the caller can fix. Its message is safe to show to people and agents.
export class ShopError extends Error {}

const toUtc = (date) => new Date(`${date}T00:00:00Z`);

function requireText(value, field, max = 80) {
  if (typeof value !== "string" || !value.trim()) throw new ShopError(`Please give a ${field}.`);
  if (value.trim().length > max) throw new ShopError(`The ${field} must be ${max} characters or fewer.`);
  return value.trim();
}

function requireService(id) {
  const service = SERVICES.find((candidate) => candidate.id === id);
  if (!service) {
    throw new ShopError(`Unknown service. Use one of: ${SERVICES.map((s) => s.id).join(", ")}.`);
  }
  return service;
}

function requireOpenDate(date, today) {
  const isDate = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date);
  const parsed = isDate ? toUtc(date) : null;
  // The round trip catches dates such as 30 February, which JavaScript rolls over.
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new ShopError("Give the date as YYYY-MM-DD.");
  }
  const daysAhead = (parsed - toUtc(today)) / DAY_MS;
  if (daysAhead < 0) throw new ShopError(`That date is in the past. Today is ${today}.`);
  if (daysAhead > DAYS_AHEAD) throw new ShopError(`Bookings open ${DAYS_AHEAD} days ahead.`);
  if (parsed.getUTCDay() === 0) throw new ShopError("The shop is closed on Sundays.");
  return date;
}

// Makes the diary look busy without storing one: two slots a day are already gone.
function takenByOthers(date) {
  const day = toUtc(date).getTime() / DAY_MS;
  return [TIMES[day % TIMES.length], TIMES[(day * 5 + 2) % TIMES.length]];
}

export function createShop({ today }) {
  const booked = [];

  function openSlots(date) {
    const taken = [...takenByOthers(date), ...booked.filter((b) => b.date === date).map((b) => b.time)];
    return TIMES.filter((time) => !taken.includes(time));
  }

  function validateBooking({ serviceId, date, time, name, vehicle }) {
    const service = requireService(serviceId);
    requireOpenDate(date, today());
    if (!openSlots(date).includes(time)) {
      throw new ShopError(`That time is not open. Open times: ${openSlots(date).join(", ") || "none"}.`);
    }
    return {
      serviceId: service.id,
      service: service.name,
      date,
      time,
      name: requireText(name, "name"),
      vehicle: requireText(vehicle, "vehicle"),
    };
  }

  return {
    services: () => [...SERVICES],
    bookings: () => [...booked],
    validateBooking,

    searchServices({ query }) {
      const words = requireText(query, "query").toLowerCase().match(/[a-z0-9]+/g) ?? [];
      return SERVICES
        .map((service) => {
          const text = `${service.name} ${service.keywords}`.toLowerCase().split(/[^a-z0-9]+/);
          return { service, hits: words.filter((word) => text.includes(word)).length };
        })
        .filter(({ hits }) => hits > 0)
        .sort((a, b) => b.hits - a.hits)
        .map(({ service }) => service);
    },

    checkAvailability({ serviceId, date }) {
      const service = requireService(serviceId);
      return { serviceId: service.id, date: requireOpenDate(date, today()), slots: openSlots(date) };
    },

    book(request) {
      const booking = validateBooking(request);
      booked.push(booking);
      return booking;
    },
  };
}
