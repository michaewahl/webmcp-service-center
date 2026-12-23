// Words for people. Agents keep the exact dates, times and results the tools use.
// Agents can send anything, so a value that does not parse is shown as it came.

export function formatDate(date) {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return String(date);
  return parsed.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

export function formatTime(time) {
  const [, hours, minutes] = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time) ?? [];
  if (!hours) return String(time);
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
}

const count = (items, noun) => `${items.length} ${noun}${items.length === 1 ? "" : "s"}`;

export function describeCall({ name, input, status, result }, serviceName) {
  if (status === "error") return result.error;

  const { query, serviceId, date } = input ?? {};
  if (name === "search_services") {
    return `Searched for “${query}”${result ? `: ${result.services.length} found` : ""}`;
  }
  if (name === "check_availability") {
    const checked = `Checked ${serviceName(serviceId) ?? serviceId} on ${formatDate(date)}`;
    return result ? `${checked}: ${count(result.slots, "open time")}` : checked;
  }

  if (status === "declined") return "You declined. Nothing was booked.";
  if (status === "cancelled") return "The agent withdrew its request. Nothing was booked.";
  const booking = result?.booking ?? input ?? {};
  const service = serviceName(booking.serviceId) ?? booking.serviceId;
  const visit = `${service} for ${formatDate(booking.date)} at ${formatTime(booking.time)}`;
  return `${status === "confirmed" ? "You confirmed" : "Asked to book"} ${visit}`;
}
