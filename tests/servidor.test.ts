import { test } from "node:test";
import assert from "node:assert/strict";
import { makeServer } from "../src/servidor.ts";

test("health, demo, simulate and page over HTTP", async () => {
  const srv = makeServer();
  await new Promise<void>((r) => srv.listen(0, "127.0.0.1", r));
  const port = (srv.address() as any).port;
  try {
    const health = await (await fetch(`http://127.0.0.1:${port}/api/health`)).json() as any;
    assert.deepEqual(health, { ok: true, agente: "ara1209", porta: 12090 });
    const demo = await (await fetch(`http://127.0.0.1:${port}/api/demo`)).json() as any;
    assert.equal(demo.scenarios.length, 4);
    const post = await (await fetch(`http://127.0.0.1:${port}/api/simulate`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scenarios: [{ name: "X", contactsPerHour: 60, handleMinutes: 5, agents: 8, costPerAgentHour: 30 }] }),
    })).json() as any;
    assert.equal(post.scenarios[0].name, "X");
    const page = await (await fetch(`http://127.0.0.1:${port}/`)).text();
    assert.ok(page.includes("Customer Service Simulator"));
  } finally { srv.close(); }
});
