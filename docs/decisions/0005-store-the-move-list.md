# 0005. Store the move list, not the position

Date: 2027-01-01 · Status: accepted

## Context
The running game has to survive a reload, support undo, and stored data must be treated as untrusted.

## Decision
- localStorage holds the list of moves (`["p","Q","0,0"]`, `["m",from,to]`, `["x"]`), the names, a resignation and whether the result is in the history.
- On load the shape is checked first, then the engine replays the list. It stops at the first illegal move and keeps the moves before it.
- Undo replays the list without its last entry. Undoing the end of a game also removes its result from the history.
- Settings and history are validated field by field and entry by entry.

## Consequences
An impossible position cannot be loaded. A change to the rules could shorten stored games, so it needs a new storage key.
