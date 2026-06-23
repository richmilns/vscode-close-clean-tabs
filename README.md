# VS Code Close Clean Tabs

Adds a Visual Studio Code command to close open editor tabs that have no Problems diagnostics.

## Command

Open the Command Palette and run:

`Close Editors Without Problems`

## Behaviour

- Closes file tabs with no diagnostics.
- Keeps tabs with errors.
- Keeps tabs with warnings by default.
- Keeps unsaved tabs by default.
- Skips excluded paths such as `/vendor/` and `/node_modules/`.

## Settings

```json
{
    "closeCleanTabs.includeWarnings": true,
    "closeCleanTabs.closeDirtyFiles": false,
    "closeCleanTabs.excludedPaths": [
        "/vendor/",
        "/node_modules/"
    ]
}
