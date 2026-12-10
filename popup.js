// Popup UI: reflect and toggle the "enabled" state stored in chrome.storage.

const toggle = document.getElementById("toggle");
const statusText = document.getElementById("statusText");
const hint = document.getElementById("hint");

const HINT_ON = "Active — new Google searches will skip AI Overviews.";
const HINT_OFF = "Paused — Google searches run normally (with AI results).";

function render(enabled) {
  toggle.checked = enabled;
  statusText.textContent = enabled ? "On" : "Off";
  hint.textContent = enabled ? HINT_ON : HINT_OFF;
}

// Load current state (default: enabled).
chrome.storage.sync.get({ enabled: true }, (data) => {
  render(data.enabled);
});

toggle.addEventListener("change", () => {
  const enabled = toggle.checked;
  chrome.storage.sync.set({ enabled });
  render(enabled);
});
