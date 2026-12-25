---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: []
---

# Live tournament page

Scope: the whole site, one page. Mode: operate. Audience: players and friends courtside, on a phone.
Job: see team score, the match being played, who is next, past results, line-ups. Data: the Google Sheet, refreshed every 15 s.
Approach: static page reading the sheet from the browser. Rejected: a referee page with login (needs a server and database; Render's free server sleeps).

## Direction contract

- **THESIS:** The page is the arena edge: LED perimeter boards run around a real badminton court. Refuses the white fixture-list app.
- **OWN-WORLD:** Court green floor with white court lines; full-width LED boards in yellow (live only), blue (Bảng A), red (Bảng B), white (next). Handjet dot type on boards and scores, Be Vietnam Pro for names on the floor.
- **STORY:** Who leads, what is on court now, who should warm up, how earlier matches ended.
- **FIRST VIEWPORT:** Running yellow board, blue and red score halves, then a full-width court seen from above with one pair at each end and their scores in the opposite service court, then a running white "next" board.
- **FORM:** seed: none (pinned) "Bạn biết kiểu dashboard chạy chạy trên sân bóng đá không", "LED quanh sân".
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Signature: boards run at one constant speed; a score that changes redraws in LED steps.
Constraints: moving text can be paused and stops under reduced motion; everything on a moving board also appears still elsewhere.
