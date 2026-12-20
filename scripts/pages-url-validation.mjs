const APPROVED_PAGES_URL = /^https:\/\/tamalab(?:-|\.)[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.pages\.dev\/$/;
const APPROVED_EXTERNAL_APP_URLS = new Set([
  "https://tama-lab.itch.io/bigblade-knight",
  "https://hirameki-soup.tamalab-hub.workers.dev/",
]);

export function isApprovedPagesUrl(value) {
  return typeof value === "string" && APPROVED_PAGES_URL.test(value);
}

// Intro pages hosted on the hub itself, such as /quiz-rush-sansu/.
const HUB_PAGE_PATH = /^\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\/$/;

export function isApprovedAppUrl(value) {
  return isApprovedPagesUrl(value)
    || APPROVED_EXTERNAL_APP_URLS.has(value)
    || (typeof value === "string" && HUB_PAGE_PATH.test(value));
}
