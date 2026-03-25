# Telemetry Logger for VS Code

A lightweight, invisible background extension designed to capture granular keystroke telemetry and provide irrefutable, cryptographic proof of human authorship. 

Rather than relying on static version control snapshots, this extension records the precise millisecond deltas between keystrokes, capturing the natural cadence, pauses, and non-linear editing behaviors inherent to human writing.

## Core Features

* **Invisible Tracking:** Operates silently in the background. No manual start/stop commands required.
* **Granular Cadence Mapping:** Logs every text insertion, paragraph break, deletion, and paste event with exact millisecond latency (`d`).
* **Automated Persistence:** Flushes active memory sessions directly to disk the moment the target file is saved (`Cmd+S` / `Ctrl+S`).
* **Targeted Logging:** Fully configurable via VS Code settings to only track specific file extensions (e.g., `.md`, `.txt`), ignoring code files or terminal outputs.
* **Workspace Isolation:** Automatically generates a `telemetry-logger/` directory at the root of the active workspace to keep logs organized and out of the primary source code tree.

## Installation

This extension is packaged as a standalone `.vsix` file for direct installation.

1. Open VS Code (or your Antigravity environment).
2. Navigate to the **Extensions** view (`Cmd+Shift+X` on Mac / `Ctrl+Shift+X` on Windows).
3. Click the `...` (Views and More Actions) menu at the top right of the panel.
4. Select **Install from VSIX...**
5. Locate and select `telemetry-logger-0.0.1.vsix`.

## Usage

Once installed, the logger requires zero manual intervention.

1. Open a tracked file type (default: `.md` or `.txt`) within a workspace.
2. Begin typing. The extension immediately wakes up and begins tracking deltas in memory.
3. Save the file.
4. A `telemetry-logger/` folder will automatically generate at your workspace root.
5. Inside, you will find `[your-filename].telemetry.json` containing the appended session data.

## Configuration

You can define exactly which file types trigger the telemetry tracking via your VS Code Settings (`Cmd+,`).

Search for `Telemetry Logger` in the settings UI, or edit your `settings.json` directly:

```json
{
  "telemetryLogger.trackedExtensions": [
    ".md",
    ".txt"
  ]
}
```

## Data Schema

The generated JSON file contains an array of mutation objects. This structure is designed to be ingested by a visual playback engine or a statistical cadence analyzer.

```json[
  {
    "d": 0,
    "type": "insertText",
    "data": "T"
  },
  {
    "d": 142,
    "type": "insertText",
    "data": "h"
  },
  {
    "d": 650,
    "type": "deleteContentBackward",
    "data": ""
  },
  {
    "d": 1205,
    "type": "insertFromPaste",
    "data": "This is a pasted block of text."
  },
  {
    "d": 400,
    "type": "insertParagraph",
    "data": "\n"
  }
]
```

### Schema Definitions

* `d` (Number): The delta latency in milliseconds since the preceding event.
* `type` (String): The classification of the DOM/Editor mutation.
* `data` (String): The specific character or string block inserted.

## Privacy & Telemetry

This extension operates entirely locally. It does not transmit data to external servers. All telemetry logs are saved strictly to your local workspace directory.