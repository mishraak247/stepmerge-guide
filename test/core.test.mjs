import test from "node:test";
import assert from "node:assert/strict";
import { coalesce, describe, toMarkdown, stats, STRINGS, maskValue } from "../src/core.mjs";
import { readFileSync } from "node:fs";

const T = (id, label, type) => ({ id, label, type });

test("typing burst in one field = one step, final value wins (8 actions, not 15)", () => {
  const ev = [];
  let v = "";
  for (const ch of "harsh@example.com") { v += ch; ev.push({ type: "input", target: T("email", "Email", "email"), value: v, at: ev.length * 90 }); }
  const steps = coalesce(ev);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].value, "harsh@example.com");
  assert.equal(steps[0].merged, 17);
});

test("fast typing does not explode: 6 fields typed fast stay 6 steps", () => {
  const ev = [];
  for (let f = 0; f < 6; f++) for (let k = 1; k <= 7; k++)
    ev.push({ type: "input", target: T("f" + f, "Field " + f), value: "x".repeat(k), at: ev.length * 30 });
  assert.equal(coalesce(ev).length, 6); // the 6-actions -> 41-steps failure, fixed
});

test("dropdown choice is never lost", () => {
  const steps = coalesce([
    { type: "click", target: T("city", "City"), at: 0 },
    { type: "select", target: T("city", "City"), value: "Mumbai", at: 500 },
    { type: "click", target: T("go", "Submit"), at: 900 },
  ]);
  assert.equal(steps.length, 3);
  assert.match(describe(steps[1]), /Mumbai/);
});

test("passwords and OTP fields are masked", () => {
  assert.equal(maskValue(T("p", "Password", "password"), "hunter2"), "••••••••");
  const steps = coalesce([{ type: "input", target: T("o", "OTP"), value: "123456", at: 0 }]);
  assert.ok(!JSON.stringify(steps).includes("123456"));
});

test("focus click absorbed; duplicate clicks collapse with count; iframe kept + labelled", () => {
  const steps = coalesce([
    { type: "click", target: T("name", "Name"), at: 0 },
    { type: "input", target: T("name", "Name"), value: "Harsh", at: 200 },
    { type: "click", target: T("pay", "Pay"), frame: "checkout", at: 1000 },
    { type: "click", target: T("pay", "Pay"), frame: "checkout", at: 1300 },
  ]);
  assert.equal(steps.length, 2);
  assert.equal(steps[1].count, 2);
  assert.match(describe(steps[1]), /inside frame: checkout/);
});

test("property: coalescing never invents steps and preserves every select (seeded)", () => {
  let seed = 42; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let trial = 0; trial < 200; trial++) {
    const ev = Array.from({ length: 30 }, (_, i) => {
      const kind = ["click", "input", "select"][Math.floor(rnd() * 3)];
      const f = Math.floor(rnd() * 4);
      return { type: kind, target: T("f" + f, "F" + f), value: "v" + i, at: i * 100 };
    });
    const steps = coalesce(ev);
    assert.ok(steps.length <= ev.length);
    assert.equal(steps.filter(s => s.type === "select").length,
                 ev.filter(e => e.type === "select").length);
    assert.deepEqual(steps.map(s => s.n), steps.map((_, i) => i + 1));
  }
});

test("markdown export + stats + i18n parity", () => {
  const ev = [{ type: "navigate", url: "https://example.com", at: 0 },
              { type: "click", target: T("b", "Start"), at: 1 }];
  const steps = coalesce(ev);
  assert.match(toMarkdown(steps, { lang: "hi" }), /क्लिक करें/);
  assert.equal(stats(ev, steps).noiseRemoved, 0);
  const keys = Object.keys(STRINGS.en).sort();
  for (const l of ["hi", "mr"]) assert.deepEqual(Object.keys(STRINGS[l]).sort(), keys);
});

test("extension manifest: MV3, minimal permissions, no host permissions", () => {
  const m = JSON.parse(readFileSync(new URL("../extension/manifest.json", import.meta.url)));
  assert.equal(m.manifest_version, 3);
  assert.deepEqual([...m.permissions].sort(), ["activeTab", "scripting", "storage"]);
  assert.equal(m.host_permissions, undefined);
  assert.equal(m.content_scripts, undefined); // injected on user invocation only
});
