// StepMerge core: turn a raw browser-action event stream into clean guide steps.
// The evidenced pain (see README): recorders that emit one step per DOM event
// turn 8 actions into 15 steps, split typing into partial snapshots, and lose
// dropdown choices. Coalescing here is semantic, not just time-based:
//  - typing in the SAME field merges into one step; final value wins
//  - password/secret fields are masked, never stored in clear text
//  - <select> changes are never dropped or merged away
//  - rapid duplicate clicks on the same target collapse (with a count)
//  - a click that only focuses a field you then type in is absorbed
//  - iframe events keep their frame label instead of vanishing

export const SECRET_RE = /pass|otp|pin|cvv|secret|token/i;

export function maskValue(field, value) {
  if (field?.type === "password" || SECRET_RE.test(field?.label || "") || SECRET_RE.test(field?.name || ""))
    return "••••••••";
  return String(value ?? "");
}

const sameTarget = (a, b) => a && b && a.type === b.type &&
  (a.target?.id || a.target?.label) === (b.target?.id || b.target?.label) &&
  (a.frame || "") === (b.frame || "");

export function coalesce(events, opts = {}) {
  const dupWindowMs = opts.dupWindowMs ?? 800;
  const steps = [];
  for (const ev of events) {
    if (!ev || !ev.type) continue;
    const last = steps[steps.length - 1];
    // Typing burst in same field -> one step, final value wins.
    if (ev.type === "input" && last?.type === "input" && sameTarget(last, ev)) {
      last.value = maskValue(ev.target, ev.value);
      last.at = ev.at; last.merged = (last.merged || 1) + 1;
      continue;
    }
    // Focus-click absorbed by following typing in same field.
    if (ev.type === "input" && last?.type === "click" && sameTarget({ ...last, type: "input" }, ev)) {
      steps.pop();
    }
    // Rapid duplicate click -> collapse with count.
    const prev = steps[steps.length - 1];
    if (ev.type === "click" && prev?.type === "click" && sameTarget(prev, ev) &&
        (ev.at ?? 0) - (prev.at ?? 0) <= dupWindowMs) {
      prev.count = (prev.count || 1) + 1; prev.at = ev.at; continue;
    }
    const step = { ...ev };
    if (ev.type === "input") step.value = maskValue(ev.target, ev.value);
    if (ev.type === "select") step.value = String(ev.value ?? ""); // never dropped
    steps.push(step);
  }
  return steps.map((s, i) => ({ n: i + 1, ...s }));
}

export const STRINGS = {
  en: { click: "Click", input: "Type in", select: "Choose", navigate: "Open", inFrame: "inside frame", times: "times", merged: "keystrokes merged" },
  hi: { click: "क्लिक करें", input: "यहाँ लिखें", select: "चुनें", navigate: "खोलें", inFrame: "फ़्रेम के अंदर", times: "बार", merged: "कीस्ट्रोक मिलाए गए" },
  mr: { click: "क्लिक करा", input: "येथे लिहा", select: "निवडा", navigate: "उघडा", inFrame: "फ्रेममध्ये", times: "वेळा", merged: "कीस्ट्रोक एकत्र केले" },
};

export function describe(step, lang = "en") {
  const t = STRINGS[lang] || STRINGS.en;
  const label = step.target?.label || step.target?.id || step.url || "element";
  let s = `${t[step.type] || step.type} “${label}”`;
  if ((step.type === "input" || step.type === "select") && step.value) s += `: ${step.value}`;
  if (step.count > 1) s += ` (${step.count} ${t.times})`;
  if (step.frame) s += ` — ${t.inFrame}: ${step.frame}`;
  return s;
}

export function toMarkdown(steps, { title = "How-to guide", lang = "en" } = {}) {
  const lines = [`# ${title}`, ""];
  for (const s of steps) lines.push(`${s.n}. ${describe(s, lang)}`);
  lines.push("", "_Recorded locally with StepMerge Guide. No data left this device._");
  return lines.join("\n") + "\n";
}

export function stats(raw, steps) {
  return { rawEvents: raw.length, steps: steps.length,
    noiseRemoved: raw.length - steps.length,
    ratio: raw.length ? +(steps.length / raw.length).toFixed(3) : 1 };
}
