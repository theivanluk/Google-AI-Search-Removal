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
// The feature can be paused from the toolbar popup; the on/off state lives
// in chrome.storage.sync under "enabled" (default: true) and is mirrored in
// a module-level variable for synchronous access inside the listener.

const UDM_VALUE = "14";

let enabled = true;

// Keep the cached flag in sync with stored state.
chrome.storage.sync.get({ enabled: true }, (data) => {
  enabled = data.enabled;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.enabled) {
    enabled = changes.enabled.newValue;
  }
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
