import assert from "node:assert/strict";
import { test } from "node:test";
import { describeCall, formatDate, formatTime } from "../src/describe.js";

const serviceName = (id) => ({ brakes: "Brake inspection and pads" })[id];
const describe = (call) => describeCall(call, serviceName);
const booking = { serviceId: "brakes", date: "2026-12-24", time: "14:30" };

test("shows dates and times the way people in the US read them", () => {
  assert.equal(formatDate("2026-12-24"), "Thu, Dec 24");
  assert.equal(formatTime("08:00"), "8:00 AM");
  assert.equal(formatTime("12:15"), "12:15 PM");
  assert.equal(formatTime("00:05"), "12:05 AM");
  assert.equal(formatTime("14:30"), "2:30 PM");
});

test("says in plain words what each call did", () => {
  assert.equal(
    describe({ name: "search_services", status: "done", input: { query: "squeaky brakes" }, result: { services: [{}] } }),
    "Searched for “squeaky brakes”: 1 found",
  );
  assert.equal(
    describe({ name: "check_availability", status: "done", input: booking, result: { slots: ["08:00", "14:30"] } }),
    "Checked Brake inspection and pads on Thu, Dec 24: 2 open times",
  );
  assert.equal(
    describe({ name: "book_appointment", status: "running", input: booking }),
    "Asked to book Brake inspection and pads for Thu, Dec 24 at 2:30 PM",
  );
});

test("describes the booking the person confirmed, not the one the agent asked for", () => {
  const edited = { ...booking, service: "Brake inspection and pads", date: "2026-12-26", time: "09:30" };
  assert.equal(
    describe({ name: "book_appointment", status: "confirmed", input: booking, result: { booking: edited } }),
    "You confirmed Brake inspection and pads for Sat, Dec 26 at 9:30 AM",
  );
});

test("says nothing was booked after a decline or a cancel", () => {
  for (const status of ["declined", "cancelled"]) {
    assert.match(describe({ name: "book_appointment", status, input: booking, result: { status } }), /Nothing was booked/);
  }
});

test("shows the reason when a call fails", () => {
  const call = { name: "check_availability", status: "error", input: {}, result: { error: "Closed on Sundays." } };
  assert.equal(describe(call), "Closed on Sundays.");
});

test("copes with missing or malformed input from an agent", () => {
  const inputs = [null, {}, { serviceId: 7, date: "soon", time: { x: 1 }, query: null }];
  for (const input of inputs) {
    for (const name of ["search_services", "check_availability", "book_appointment"]) {
      assert.equal(typeof describe({ name, status: "running", input }), "string");
    }
  }
  assert.equal(formatDate("soon"), "soon");
  assert.equal(formatTime("99:99"), "99:99");
});
