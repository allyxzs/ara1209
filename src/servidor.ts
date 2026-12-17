// servidor.ts — local HTTP server, 127.0.0.1 only, stdlib only.
import { createServer } from "node:http";
import { demo, simulate, SimError } from "./core.ts";
import { PAGE } from "./pagina.ts";
export const PORTA = 12090;
export function makeServer() {
  return createServer((req, res) => {
    const json = (code: number, obj: unknown) => {
      const body = JSON.stringify(obj);
      res.writeHead(code, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) });
      res.end(body);
    };
    if (req.url === "/api/health") return json(200, { ok: true, agente: "ara1209", porta: PORTA });
    if (req.url === "/api/demo") return json(200, demo());
    if (req.url === "/api/simulate" && req.method === "POST") {
      let raw = ""; req.on("data", (c) => { raw += c; });
      req.on("end", () => {
        try { json(200, simulate(JSON.parse(raw || "{}"))); }
        catch (e) { json(400, { error: e instanceof Error ? e.message : String(e) }); }
      });
      return;
    }
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(PAGE); return;
    }
    json(404, { error: "not found" });
  });
}
export function servir(porta = PORTA): void {
  makeServer().listen(porta, "127.0.0.1", () =>
    console.log(`ARA 1209 Customer Service Simulator at http://127.0.0.1:${porta}/`));
}
export { SimError };
