# 0019. Replay, export and import

Date: 2027-01-01 · Status: accepted

## Context
Players want to look at finished games again, and to keep their data or move it to another device. All data is in localStorage, which is limited to about 5 MB and belongs to one browser. A file from outside can contain anything.

## Decision
**Replay**
- History entries get the optional fields `moves` and `expansions`, so the key `hive_history_v1` stays and old entries remain valid. Only the newest 100 games of up to 500 turns keep them. A fixed limit is simpler than measuring the storage and leaves room for thousands of results.
- The replay lies on top of the game screen, which stays mounted and inert. Opening and closing it does not lay out the running game again, and the dialog that started it stays open in the background, which already stops the clock.
- The view is fitted once to all spaces the game ever used. Following the hive would repaint the whole board on some steps.
- Both panels have the controls, as with the tools (ADR 0010).

**Export and import**
- One versioned JSON file with the fields as stored, so the checks for stored data (ADR 0005) also check an import.
- Parts are applied through the stores. Writing localStorage and reloading would let a running clock save its own game over the imported one.
- The history is merged by game id, because replacing it would lose games. The running game and the settings can only be replaced, so that is never selected by itself.
- The history is written first. It is the only part that can be too large; if it does not fit, nothing else has changed.
- Sharing uses a `.txt` file: JSON is not among the file types browsers let a page share.
- It is an own dialog in the menu, not a settings tab. Settings are a form with Save and Cancel, and its tab row is full on phones.

## Consequences
The Content-Security-Policy stays unchanged: a download from a `blob:` link and reading a picked file need no exception. `npm run verify:offline` proves it in Chrome with the production headers. Two different games that started in the same millisecond on two devices would count as one. Changing a stored field now also affects exported files and needs a new format version.
