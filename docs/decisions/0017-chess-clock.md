# 0017. Optional chess clock

Date: 2027-01-01 · Status: accepted

## Context
Some players want a time limit. A clock that counts seconds would refresh an e-ink screen all the time, and the app can be hidden, closed or reloaded at any moment.

## Decision
- The clock is off by default. Limit and used time per player are stored with the game as the optional field `clock`, so the storage key stays and older saves load as games without a clock.
- Time is measured as the difference of two `performance.now()` values, not by counting ticks. Changing the system time has no effect on it. Only the used time is stored, never a point in time, so a closed app uses none.
- One timer fires when the time left reaches a multiple of 10 seconds. It saves the used time, and the display is derived from that. Minutes, the last-minute steps and the end of the time all fall on such a multiple, so no second timer is needed.
- Hiding or closing the app and opening a dialog count and save the time at once and stop the clock.
- A loss on time follows from the used time reaching the limit; there is no extra field. The history has the new value `time` for `how`.
- Undo gives no time back. Otherwise undo would be a way to gain time, and the time of every turn would have to be stored. Undoing a loss on time gives one minute, because the game could not go on without any.
- The time stands below the queen count in the status line, so it takes no width from the message.

## Consequences
A running clock writes to localStorage every 10 seconds; after a crash up to 10 seconds are not counted. Players can pause the clock by opening the menu, which is fine at one table. An older version of the app would drop history entries with `time`.
