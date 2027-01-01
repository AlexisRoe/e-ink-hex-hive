# 0009. Tap with one finger, pan with two

Date: 2027-01-01 · Status: accepted

## Context
E-ink tablets react slowly and are often used with a pen or a resting hand. An accidental pan repaints the whole board.

## Decision
One finger or a pen only taps. Panning takes two fingers or a mouse, zooming a pinch, the wheel or the buttons. Movement of up to 12 pixels is still a tap. Redraws while panning are limited to one every 120 ms. Holding a stack for half a second shows its contents; so does a tap, unless the tap plays a move.

## Consequences
One-finger panning does not work. The hive is always fitted into view, so panning is rarely needed.
