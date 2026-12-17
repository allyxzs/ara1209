import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PAGE } from "../src/pagina.ts";

function dicts(): Record<string, Record<string, string>> {
  const m = PAGE.match(/const I18N=(\{.*?\});\n/s);
  assert.ok(m, "I18N dictionary present");
  return JSON.parse(m[1]);
}
test("trilingual: en/pt/es dictionaries with identical keys", () => {
  const d = dicts();
  assert.deepEqual(Object.keys(d).sort(), ["en", "es", "pt"]);
  const keys = Object.keys(d.en).sort();
  assert.deepEqual(Object.keys(d.pt).sort(), keys);
  assert.deepEqual(Object.keys(d.es).sort(), keys);
  assert.ok(keys.length >= 25);
  for (const lang of ["en", "pt", "es"])
    for (const k of keys) assert.ok(d[lang][k].length > 0, `${lang}.${k} empty`);
});
test("selector, localStorage preference, English default", () => {
  assert.ok(PAGE.includes('data-lang="en"') && PAGE.includes('data-lang="pt"') && PAGE.includes('data-lang="es"'));
  assert.ok(PAGE.includes('localStorage.getItem("ara1209-lang")'));
  assert.ok(PAGE.includes('localStorage.setItem("ara1209-lang"'));
  assert.ok(PAGE.includes('||"en"'));
  assert.ok(PAGE.includes("document.documentElement.lang"));
});
test("three READMEs exist and link each other", () => {
  const en = readFileSync(new URL("../README.md", import.meta.url), "utf-8");
  const pt = readFileSync(new URL("../README.pt-BR.md", import.meta.url), "utf-8");
  const es = readFileSync(new URL("../README.es.md", import.meta.url), "utf-8");
  for (const r of [en, pt, es]) {
    assert.ok(r.includes("README.pt-BR.md") && r.includes("README.es.md") && r.includes("README.md"));
    assert.ok(r.includes("assets/demo.gif") && r.includes("assets/print.png") && r.includes("assets/grafico.svg"));
  }
});
