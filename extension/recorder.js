// Injected on user invocation only (activeTab). Records semantic actions,
// not raw keystrokes: input events carry the field's current value and the
// coalescing core merges bursts. Password values never leave this script.
(() => {
  if (window.__stepmerge) return; window.__stepmerge = true;
  const frame = window.top === window ? "" : (location.hostname || "iframe");
  const label = (el) => (el.getAttribute?.("aria-label") || el.labels?.[0]?.textContent ||
    el.placeholder || el.name || el.id || el.textContent || el.tagName || "").trim().slice(0, 80);
  const send = (ev) => chrome.runtime.sendMessage({ kind: "event", ev: { ...ev, frame, at: Date.now() } });
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a,button,[role=button],input,select,textarea") || e.target;
    send({ type: "click", target: { id: el.id || label(el), label: label(el) } });
  }, true);
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!("value" in el)) return;
    const secret = el.type === "password";
    send({ type: "input", target: { id: el.id || label(el), label: label(el), type: el.type },
           value: secret ? "••••••••" : el.value });
  }, true);
  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.tagName === "SELECT")
      send({ type: "select", target: { id: el.id || label(el), label: label(el) },
             value: el.selectedOptions?.[0]?.textContent?.trim() || el.value });
  }, true);
})();
