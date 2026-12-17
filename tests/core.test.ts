import { test } from "node:test";
import assert from "node:assert/strict";
import { chartSvg, demo, erlangC, simulate } from "../src/core.ts";

test("demo: 4 channels, totals and cheapest", () => {
  const d = demo() as any;
  assert.equal(d.scenarios.length, 4);
  assert.equal(d.totalContactsPerHour, 330);
  assert.ok(d.meanWaitMinutes > 0 && d.meanOccupancyPct > 50);
  assert.ok(["Phone", "Chat", "E-mail", "WhatsApp"].includes(d.cheapestChannel));
});
test("more agents -> less wait (Erlang-C monotonic)", () => {
  const few = erlangC(120, 6, 14), many = erlangC(120, 6, 20);
  assert.ok(many.waitMinutes < few.waitMinutes);
  assert.ok(many.rho < few.rho && many.serviceLevel > few.serviceLevel);
});
test("unstable queue is flagged, not faked", () => {
  const s = simulate({ scenarios: [{ name: "X", contactsPerHour: 200, handleMinutes: 10, agents: 10, costPerAgentHour: 30 }] }) as any;
  assert.equal(s.scenarios[0].status, "unstable");
  assert.equal(s.scenarios[0].serviceLevel20sPct, 0);
});
test("cost per contact math", () => {
  const s = simulate({ scenarios: [{ name: "X", contactsPerHour: 100, handleMinutes: 6, agents: 20, costPerAgentHour: 40, hoursPerDay: 8 }] }) as any;
  assert.equal(s.scenarios[0].costPerContact, 8);
  assert.equal(s.scenarios[0].dailyCost, 6400);
});
test("validation rejects bad input", () => {
  assert.throws(() => simulate({ scenarios: [] }));
  assert.throws(() => simulate({ scenarios: [{ name: "X", contactsPerHour: 0, handleMinutes: 6, agents: 5, costPerAgentHour: 30 }] }));
  assert.throws(() => simulate({ scenarios: [{ name: "X", contactsPerHour: 10, handleMinutes: 6, agents: 0, costPerAgentHour: 30 }] }));
});
test("chart is deterministic svg with channels", () => {
  assert.equal(chartSvg(), chartSvg());
  assert.ok(chartSvg().includes("WhatsApp") && chartSvg().startsWith("<svg"));
});
