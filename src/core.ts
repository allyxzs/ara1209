// core.ts — ARA 1209 Customer Service Simulator: Erlang-C queue scenarios.
export interface Scenario { name: string; contactsPerHour: number; handleMinutes: number;
  agents: number; costPerAgentHour: number; hoursPerDay?: number; }
export interface Result { name: string; contactsPerHour: number; agents: number;
  occupancyPct: number; waitProbabilityPct: number; meanWaitMinutes: number;
  serviceLevel20sPct: number; costPerContact: number; dailyCost: number; status: string; }
export class SimError extends Error {}
const r2 = (x: number): number => Math.round(x * 100) / 100;

export function erlangC(contactsPerHour: number, handleMinutes: number, agents: number):
  { rho: number; pw: number; waitMinutes: number; serviceLevel: number } {
  const mu = 60 / handleMinutes;              // contacts/hour one agent can handle
  const offered = contactsPerHour / mu;       // Erlangs
  const rho = offered / agents;
  if (rho >= 1) return { rho, pw: 1, waitMinutes: 240, serviceLevel: 0 };
  let sum = 0, term = 1;
  for (let k = 0; k < agents; k++) { if (k > 0) term *= offered / k; sum += term; }
  const last = (term * offered / agents) / (1 - rho);
  const pw = last / (sum + last);
  const waitMinutes = pw / (agents * mu - contactsPerHour) * 60;
  const serviceLevel = 1 - pw * Math.exp(-(agents * mu - contactsPerHour) * 20 / 3600);
  return { rho, pw, waitMinutes, serviceLevel };
}

function validate(s: Scenario): void {
  if (!s || typeof s.name !== "string" || !s.name) throw new SimError("scenario needs a name");
  for (const k of ["contactsPerHour", "handleMinutes", "costPerAgentHour"] as const)
    if (!(s[k] > 0)) throw new SimError(`${s.name}: ${k} must be > 0`);
  if (!Number.isInteger(s.agents) || s.agents < 1) throw new SimError(`${s.name}: agents must be an integer >= 1`);
}

export function simulate(input: unknown): Record<string, unknown> {
  const list: Scenario[] = Array.isArray(input) ? input
    : (input as { scenarios?: Scenario[] })?.scenarios ?? [];
  if (!list.length) throw new SimError("no scenarios: expected {\"scenarios\":[...]}");
  const results: Result[] = list.map((s) => {
    validate(s);
    const e = erlangC(s.contactsPerHour, s.handleMinutes, s.agents);
    const hours = s.hoursPerDay ?? 8;
    return { name: s.name, contactsPerHour: s.contactsPerHour, agents: s.agents,
      occupancyPct: r2(e.rho * 100), waitProbabilityPct: r2(e.pw * 100),
      meanWaitMinutes: r2(e.waitMinutes), serviceLevel20sPct: r2(e.serviceLevel * 100),
      costPerContact: r2(s.agents * s.costPerAgentHour / s.contactsPerHour),
      dailyCost: r2(s.agents * s.costPerAgentHour * hours),
      status: e.rho >= 1 ? "unstable" : e.rho >= 0.9 || e.waitMinutes > 5 ? "warn" : "stable" };
  });
  const totalContacts = results.reduce((n, r) => n + r.contactsPerHour, 0);
  const meanWait = results.reduce((n, r) => n + r.meanWaitMinutes * r.contactsPerHour, 0) / totalContacts;
  const meanOcc = results.reduce((n, r) => n + r.occupancyPct * r.contactsPerHour, 0) / totalContacts;
  const cheapest = [...results].sort((x, y) => x.costPerContact - y.costPerContact)[0];
  return { date: "2026-12-17", scenarios: results, totalContactsPerHour: totalContacts,
    meanWaitMinutes: r2(meanWait), meanOccupancyPct: r2(meanOcc),
    cheapestChannel: cheapest.name,
    kpis: [{ k: "k1", v: String(totalContacts) }, { k: "k2", v: r2(meanWait).toFixed(1) + " min" },
           { k: "k3", v: Math.round(meanOcc) + "%" }, { k: "k4", v: cheapest.name }],
    rows: results.map((r) => ({ name: r.name, value: r.meanWaitMinutes.toFixed(1) + " min",
      detail: `${r.contactsPerHour}/h · ${r.agents} agents · occ ${Math.round(r.occupancyPct)}% · SL20s ${Math.round(r.serviceLevel20sPct)}% · ${r.costPerContact.toFixed(2)}/contact`,
      status: r.status, fill: Math.min(100, r.occupancyPct) })) };
}

export const DEMO = { scenarios: [
  { name: "Phone", contactsPerHour: 120, handleMinutes: 6, agents: 16, costPerAgentHour: 38, hoursPerDay: 8 },
  { name: "Chat", contactsPerHour: 90, handleMinutes: 9, agents: 18, costPerAgentHour: 34, hoursPerDay: 8 },
  { name: "E-mail", contactsPerHour: 45, handleMinutes: 12, agents: 11, costPerAgentHour: 32, hoursPerDay: 8 },
  { name: "WhatsApp", contactsPerHour: 75, handleMinutes: 7, agents: 12, costPerAgentHour: 36, hoursPerDay: 8 },
]};
export function demo(): Record<string, unknown> { return simulate(DEMO); }

export function report(sim: Record<string, unknown>, lang = "en"): string {
  const titles: Record<string, string> = {
    en: "ARA 1209 Customer Service Simulator — demo (fictional channels) (2026-12-17)",
    pt: "ARA 1209 Simulador de Atendimento ao Cliente — demo (canais fictícios) (2026-12-17)",
    es: "ARA 1209 Simulador de Atención al Cliente — demo (canales ficticios) (2026-12-17)" };
  const lines = [titles[lang] ?? titles.en];
  for (const r of sim.scenarios as Result[])
    lines.push(`- ${r.name.padEnd(10)} ${String(r.contactsPerHour).padStart(4)}/h agents ${String(r.agents).padStart(3)}` +
      ` occ ${r.occupancyPct.toFixed(0).padStart(3)}% wait ${r.meanWaitMinutes.toFixed(1).padStart(6)} min` +
      ` SL20s ${r.serviceLevel20sPct.toFixed(0).padStart(3)}% cost/contact ${r.costPerContact.toFixed(2).padStart(6)} ${r.status}`);
  lines.push(`${sim.totalContactsPerHour} contacts/hour · mean wait ${sim.meanWaitMinutes} min · ` +
    `mean occupancy ${sim.meanOccupancyPct}% · cheapest ${sim.cheapestChannel}`);
  return lines.join("\n") + "\n";
}

export function chartSvg(): string {
  const sim = demo(); const rows = sim.scenarios as Result[];
  const max = Math.max(...rows.map((r) => r.meanWaitMinutes), 1);
  let bars = "";
  rows.forEach((r, i) => {
    const w = Math.round(520 * r.meanWaitMinutes / max);
    bars += `<text x="24" y="${86 + i * 52}" fill="#f4f6fb" font-size="17">${r.name}</text>` +
      `<rect x="150" y="${66 + i * 52}" width="${w}" height="26" rx="8" fill="#fb923c"/>` +
      `<text x="${162 + w}" y="${86 + i * 52}" fill="#facc15" font-size="16">${r.meanWaitMinutes.toFixed(1)} min</text>\n`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${110 + rows.length * 52}" viewBox="0 0 760 ${110 + rows.length * 52}">\n` +
    `<rect width="760" height="${110 + rows.length * 52}" fill="#170d05"/>\n` +
    `<text x="24" y="40" fill="#fb923c" font-size="22" font-weight="bold">ARA 1209 · mean wait by channel (min)</text>\n${bars}</svg>\n`;
}
