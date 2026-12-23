import assert from "node:assert/strict";
import { test } from "node:test";
import { runScriptedAgent } from "../src/scripted-agent.js";
import { createShop } from "../src/shop.js";
import { registerTools } from "../src/tools.js";

// Chrome 159 hands object results back from executeTool() as JSON strings.
function createFakeModelContext() {
  const tools = [];
  return {
    registerTool: async (tool) => tools.push(tool),
    getTools: async () => tools,
    executeTool: async (tool, input, options) => JSON.stringify(await tool.execute(input, options)),
  };
}

test("the scripted agent gets from a symptom to a booking the person confirms", async () => {
  const shop = createShop({ today: () => "2026-03-02" });
  const modelContext = createFakeModelContext();
  const page = {
    showServices() {},
    showAvailability() {},
    requestBooking: async (request) => shop.book(request),
  };
  await registerTools({ modelContext, shop, page, onCall() {} });

  await runScriptedAgent({
    modelContext, date: "2026-03-03", signal: new AbortController().signal, pauseMs: 0,
  });

  assert.deepEqual(shop.bookings().map(({ serviceId, date }) => ({ serviceId, date })), [
    { serviceId: "brakes", date: "2026-03-03" },
  ]);
});
