# OrganizedTABS

OrganizedTABS is a lightweight Chrome extension that organizes browser tabs into color-coded groups based on domain names and predefined smart rules. It runs entirely locally, requires no external APIs or AI processing, and operates instantly without internet dependence.

## Features

* Local Smart Grouping: Groups open tabs by their core domain names (such as GitHub, YouTube, or StackOverflow) in milliseconds.
* System and Search Isolation: Automatically detects and separates system tabs (chrome://) and active search engine pages to prevent workspace clutter.
* Automated Color Coding: Assigns distinct Chrome group colors to newly created tab clusters for clear visual navigation.
* Privacy-First Architecture: No data leaves your machine. The extension requires no external API keys, tracking scripts, or remote server connections.

## Installation

To load this extension directly into a Chromium-based browser:

1. Download or clone this repository to your local machine.
2. Open Google Chrome and navigate to chrome://extensions/.
3. Enable "Developer mode" using the toggle switch in the top right corner.
4. Click the "Load unpacked" button in the top left corner.
5. Select the folder containing the OrganizedTABS files (including manifest.json and popup.html).
6. The extension is now active. Pin it to your toolbar for quick access.

## Project Structure

```text
OrganizedTABS/
├── manifest.json   # Extension configuration and permissions (Manifest V3)
├── popup.html      # Modern dark-mode user interface using Tailwind CSS
├── popup.js        # Core grouping logic and URL processing algorithms
└── README.md       # Project documentation
