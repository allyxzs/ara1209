// main.ts — CLI: demo | simulate <file.json> | grafico [out.svg] | serve | --version [--lang en|pt|es]
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chartSvg, demo, report, simulate } from "./core.ts";
import { servir, PORTA } from "./servidor.ts";
export const VERSAO = "1.0.0";
export function main(argv: string[]): number {
  const [cmd, ...rest] = argv;
  const li = rest.indexOf("--lang");
  const lang = li >= 0 && ["pt", "es"].includes(rest[li + 1]) ? rest[li + 1] : "en";
  try {
    if (cmd === "--version" || cmd === "version") console.log(`ara1209 ${VERSAO}`);
    else if (!cmd || cmd === "help" || cmd === "--help")
      console.log("ARA 1209 Customer Service Simulator\n  demo | simulate exemplo/cenarios.json | grafico [out.svg] | serve | --version  [--lang en|pt|es]");
    else if (cmd === "demo") { const d = demo();
      console.log(rest.includes("--json") ? JSON.stringify(d, null, 2) : report(d, lang).trimEnd()); }
    else if (cmd === "simulate" || cmd === "simular") {
      const file = rest.find((x) => !x.startsWith("--") && x !== lang);
      if (!file) throw new Error("usage: ara1209 simulate exemplo/cenarios.json");
      const sim = simulate(JSON.parse(readFileSync(file, "utf-8")));
      console.log(rest.includes("--json") ? JSON.stringify(sim, null, 2) : report(sim, lang).trimEnd());
    } else if (cmd === "grafico") {
      const file = rest.find((x) => !x.startsWith("--")) ?? "assets/grafico.svg";
      writeFileSync(file, chartSvg()); console.log(`wrote ${file}`);
    } else if (cmd === "serve") servir(PORTA);
    else { console.error(`unknown command: ${cmd}`); return 2; }
    return 0;
  } catch (e) { console.error(`error: ${e instanceof Error ? e.message : String(e)}`); return 1; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  process.exitCode = main(process.argv.slice(2));
