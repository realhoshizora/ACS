# Design

The arena edge: LED perimeter boards around a badminton court. Source of truth for values: `public/style.css`.

## Color
- Floor `#0d6e52`, unlit panel `#0a4d3a`, frame `#06281e`, secondary text `#cfeadf`.
- Bảng A `#1b2fe0`, Bảng B `#d81f18`. White board with blue text: title and next match. Yellow `#ffe100`: a match being played, plus the "tied" board at the end.

## Type
- Handjet: boards, scores, tier letters, team names. Its dotted zero reads as an 8, so `LEDZero.woff` replaces U+0030; keep it.
- Be Vietnam Pro 500/700: player names on the floor, headings, notes.

## Rules
- A lit half means that side won. Unlit means lost or not played yet.
- Names and scores sit inside the service courts, never across a line.
- Boards all run at 75 px/s, can be paused, and stop under reduced motion. Anything on a moving board also appears still on the page.
- A changed score redraws top to bottom in steps. No other motion.
- Square corners, no shadows.
- Referee page: the two team colors fill the screen as tap targets. Scores change instantly there, with no redraw effect. Yellow marks the main action and the live match.
