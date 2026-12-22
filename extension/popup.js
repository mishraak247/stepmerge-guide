import { coalesce, toMarkdown, stats } from "./core.mjs";
const out = document.getElementById("out");
async function render() {
  const { events = [] } = await chrome.storage.local.get({ events: [] });
  const steps = coalesce(events);
  const s = stats(events, steps);
  out.textContent = steps.length
    ? toMarkdown(steps) + `\n(${s.rawEvents} raw events → ${s.steps} steps, ${s.noiseRemoved} noise removed)`
    : "No steps yet.";
  return steps;
}
document.getElementById("start").onclick = async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // allFrames: clicks inside iframes are recorded and labelled, not lost.
  await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["recorder.js"] });
  out.textContent = "Recording… do the workflow, then reopen this popup.";
};
document.getElementById("export").onclick = async () => {
  const steps = await render();
  await navigator.clipboard.writeText(toMarkdown(steps));
  out.textContent += "\nCopied to clipboard.";
};
document.getElementById("clear").onclick = async () => { await chrome.storage.local.set({ events: [] }); render(); };
render();
