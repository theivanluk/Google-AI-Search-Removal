// Google AI Search Removal
// Forces Google into the classic "Web" results view by ensuring every
// Google search carries the udm=14 parameter. This strips AI Overviews,
// knowledge panels, and other widgets, leaving plain link results.
//
// Approach: listen for top-frame navigations to a Google /search page.
// If udm=14 is not already present, rewrite the URL and redirect the tab.
// Because the rewritten URL already has udm=14, the follow-up navigation
// it triggers is ignored here — so there is no redirect loop.
//
// Clicking the toolbar icon toggles the feature on/off. The state lives in
// chrome.storage.sync under "enabled" (default: true) and is mirrored in a
// module-level variable for synchronous access inside the navigation
// listener. When inactive, the toolbar icon is swapped for a grayed-out
// variant with an "OFF" badge.

const UDM_VALUE = "14";

const ICON_ON = {
  16: "icons/icon-16.png",
  32: "icons/icon-32.png",
  48: "icons/icon-48.png",
  128: "icons/icon-128.png",
};
const ICON_OFF = {
  16: "icons/icon-off-16.png",
  32: "icons/icon-off-32.png",
  48: "icons/icon-off-48.png",
  128: "icons/icon-off-128.png",
};

let enabled = true;

// Reflect the current state in the toolbar icon, badge, and tooltip.
function updateAction() {
  chrome.action.setIcon({ path: enabled ? ICON_ON : ICON_OFF });
  chrome.action.setBadgeText({ text: enabled ? "" : "OFF" });
  chrome.action.setBadgeBackgroundColor({ color: "#5f6368" });
  chrome.action.setTitle({
    title: enabled
      ? "Google AI Search Removal: ON (click to disable)"
      : "Google AI Search Removal: OFF (click to enable)",
  });
}

// Load stored state on startup and initialize the icon.
chrome.storage.sync.get({ enabled: true }, (data) => {
  enabled = data.enabled;
  updateAction();
});

// Keep the cached flag and icon in sync if state changes elsewhere
// (e.g. another synced browser).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.enabled) {
    enabled = changes.enabled.newValue;
    updateAction();
  }
});

// Clicking the toolbar icon flips the feature on/off.
chrome.action.onClicked.addListener(() => {
  enabled = !enabled;
  updateAction();
  chrome.storage.sync.set({ enabled });
});

// Matches google.com, google.co.uk, google.de, etc. — but not lookalikes
// like "notgoogle.com" or "google.evil.com".
function isGoogleHost(hostname) {
  return /(^|\.)google\.[a-z.]+$/i.test(hostname);
}

function needsRewrite(url) {
  if (!isGoogleHost(url.hostname)) return false;
  if (url.pathname !== "/search") return false;
  // Leave image/news/etc. tbm searches alone; only touch standard queries.
  if (url.searchParams.has("tbm")) return false;
  return url.searchParams.get("udm") !== UDM_VALUE;
}

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (!enabled) return;
  // Only act on the main frame, never iframes.
  if (details.frameId !== 0) return;

  let url;
  try {
    url = new URL(details.url);
  } catch (e) {
    return;
  }

  if (!needsRewrite(url)) return;

  url.searchParams.set("udm", UDM_VALUE);
  chrome.tabs.update(details.tabId, { url: url.toString() });
});
