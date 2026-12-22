chrome.runtime.onMessage.addListener((msg) => {
  if (msg.kind !== "event") return;
  chrome.storage.local.get({ events: [] }, ({ events }) => {
    events.push(msg.ev);
    chrome.storage.local.set({ events: events.slice(-2000) });
  });
});
