/**
 * OrganizedTabs — popup.js
 * Runs entirely on local rules. No API or AI.
 */

// Chrome tab group colors (each group gets a different color)
const GROUP_COLORS = [
  "blue",
  "red",
  "yellow",
  "green",
  "pink",
  "purple",
  "cyan",
  "orange",
];

// Known multi-part top-level domains (co.uk, etc.)
const MULTI_PART_TLDS = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "com.au",
  "co.jp",
  "com.br",
  "co.nz",
]);

const groupBtn = document.getElementById("groupBtn");
const infoBox = document.getElementById("infoBox");

let colorIndex = 0;

// --- Helper functions ---

/**
 * Updates the info box.
 * @param {string} message HTML or plain text
 * @param {"idle"|"loading"|"success"|"error"} state
 */
function setInfo(message, state = "idle") {
  infoBox.innerHTML = message;
  infoBox.className = "info-box";
  if (state !== "idle") {
    infoBox.classList.add(state);
  }
}

/** Lock / unlock UI while processing */
function setBusy(busy) {
  groupBtn.disabled = busy;
}

/** Returns the next group color in rotation */
function nextGroupColor() {
  const color = GROUP_COLORS[colorIndex % GROUP_COLORS.length];
  colorIndex++;
  return color;
}

/**
 * Is this a system / local page? (chrome://, extension, edge://, etc.)
 * @param {string} url
 */
function isSystemUrl(url) {
  if (!url) return true;
  const prefixes = [
    "chrome://",
    "chrome-extension://",
    "edge://",
    "about:",
    "brave://",
    "devtools://",
  ];
  return prefixes.some((p) => url.startsWith(p));
}

/**
 * Is this a search engine results page?
 * @param {string} url
 */
function isSearchPage(url) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const q = parsed.searchParams;

    if (/\.google\./.test(host) && path.startsWith("/search")) return true;
    if (host.includes("bing.com") && path.includes("/search")) return true;
    if (host.includes("duckduckgo.com") && (q.has("q") || path.includes("/"))) return true;
    if (host.includes("yahoo.") && path.includes("/search")) return true;
    if (host.includes("ecosia.org") && path.includes("/search")) return true;
    if (host.includes("yandex.") && (path.includes("/search") || q.has("text"))) return true;
    if (host.includes("search.brave.com")) return true;

    return false;
  } catch {
    return false;
  }
}

/**
 * Extracts the main domain name from a hostname.
 * e.g. news.ycombinator.com → Ycombinator, github.com → Github
 * @param {string} hostname
 * @returns {string}
 */
function extractDomainName(hostname) {
  let host = hostname.replace(/^www\./i, "").toLowerCase();
  const parts = host.split(".").filter(Boolean);

  if (parts.length === 0) return "Unknown";

  let registrable = parts[parts.length - 2] || parts[0];
  if (parts.length >= 3) {
    const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (MULTI_PART_TLDS.has(lastTwo)) {
      registrable = parts[parts.length - 3] || registrable;
    }
  }

  return registrable.charAt(0).toUpperCase() + registrable.slice(1);
}

/**
 * Determines the group name for a tab based on its URL.
 * @param {chrome.tabs.Tab} tab
 * @returns {string|null} null = cannot be grouped / skip
 */
function getGroupNameForTab(tab) {
  const url = tab.url || "";

  if (isSystemUrl(url)) {
    return "System";
  }

  if (isSearchPage(url)) {
    return "Searches";
  }

  try {
    const { hostname } = new URL(url);
    if (!hostname) return null;
    return extractDomainName(hostname);
  } catch {
    return null;
  }
}

/**
 * Buckets tabs by group name.
 * @param {chrome.tabs.Tab[]} tabs
 * @returns {Record<string, number[]>}
 */
function buildGroups(tabs) {
  /** @type {Record<string, number[]>} */
  const groups = {};

  for (const tab of tabs) {
    if (tab.id == null) continue;

    const groupName = getGroupNameForTab(tab);
    if (!groupName) continue;

    if (!groups[groupName]) {
      groups[groupName] = [];
    }
    groups[groupName].push(tab.id);
  }

  return groups;
}

/**
 * Creates Chrome tab groups for buckets with at least 2 tabs.
 * @param {Record<string, number[]>} groups
 * @returns {Promise<{groupCount: number, tabCount: number}>}
 */
async function applyTabGroups(groups) {
  let groupCount = 0;
  let tabCount = 0;

  for (const [groupName, tabIds] of Object.entries(groups)) {
    if (!Array.isArray(tabIds) || tabIds.length < 2) continue;

    try {
      const groupId = await chrome.tabs.group({ tabIds });

      await chrome.tabGroups.update(groupId, {
        title: groupName.slice(0, 32),
        color: nextGroupColor(),
      });

      groupCount++;
      tabCount += tabIds.length;
    } catch (err) {
      console.warn(`Could not create group "${groupName}":`, err);
    }
  }

  return { groupCount, tabCount };
}

/**
 * Main grouping flow.
 */
async function groupTabsSmart() {
  setBusy(true);
  setInfo("Analyzing tabs…", "loading");

  try {
    const tabs = await chrome.tabs.query({ currentWindow: true });

    if (tabs.length === 0) {
      throw new Error("No tabs found in this window.");
    }

    const groups = buildGroups(tabs);
    const eligible = Object.values(groups).filter((ids) => ids.length >= 2).length;

    if (eligible === 0) {
      throw new Error(
        "Not enough tabs to group. You need at least 2 tabs from the same domain."
      );
    }

    colorIndex = 0;
    const { groupCount, tabCount } = await applyTabGroups(groups);

    if (groupCount === 0) {
      throw new Error("No groups could be created.");
    }

    setInfo(
      `<strong>${tabCount}</strong> tabs organized · <strong>${groupCount}</strong> groups created.`,
      "success"
    );
  } catch (err) {
    console.error("Grouping error:", err);
    setInfo(err.message || "An unknown error occurred.", "error");
  } finally {
    setBusy(false);
  }
}

groupBtn.addEventListener("click", groupTabsSmart);
