# Google AI Search Removal

A tiny Chrome/Edge browser extension that automatically appends `&udm=14` to your Google searches.

The `udm=14` parameter forces Google into its classic **"Web"** results view — plain blue links, no AI Overviews, no featured snippets, no shopping carousels, no "People also ask" clutter. It's the fastest, quietest version of Google search.

## What it does

Whenever you run a Google search — whether you type it in the address bar, use the search box, or follow a search link — the extension rewrites the URL to include `udm=14` before the page loads. If `udm=14` is already present, it does nothing (no redirect loops).

- Works across Google regional domains (`google.com`, `google.co.uk`, `google.de`, …)
- Leaves image/news/video tab searches (`tbm=…`) untouched
- **One-click toggle** — click the toolbar icon to pause/resume without uninstalling (state is remembered and synced across your signed-in browsers)
- No tracking, no network calls, no data collection — it only reads and rewrites the URL of Google search navigations

## Toggle it on/off

Just click the extension's toolbar icon to flip it on or off:

- **On** (default) — full-color icon; Google searches get `udm=14` and skip AI Overviews.
- **Off** — grayed-out icon with an **OFF** badge; Google searches run normally, with AI results.

The setting persists and syncs via `chrome.storage.sync`.

## Install (unpacked)

1. Clone or download this repo.
2. Open `chrome://extensions` (or `edge://extensions`).
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select this folder.
5. Run any Google search — the URL will now carry `udm=14`.

To confirm it's working, search for something and check the address bar: the URL should end with `&udm=14`.

## How it works

`background.js` is a Manifest V3 service worker that listens on
`chrome.webNavigation.onBeforeNavigate`. For top-frame navigations to a Google
`/search` page that lack `udm=14`, it rewrites the URL and calls
`chrome.tabs.update` to redirect the tab. The rewritten URL already contains
`udm=14`, so the resulting navigation is ignored — preventing any loop.

## Permissions

| Permission | Why |
|---|---|
| `webNavigation` | Detect when you navigate to a Google search page |
| `tabs` | Redirect the current tab to the `udm=14` URL |
| `storage` | Remember the on/off toggle state and update the toolbar icon |
| `host_permissions` (Google search) | Scope the above to Google search URLs only |

## License

MIT — see [LICENSE](LICENSE).
