# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: static HTML/CSS/JS, no build step. It reads the tournament Google Sheet directly; an Apps Script bound to the sheet writes scores. Hosted as a Render static site from a GitHub repo.

## Users

Players and friends at a small amateur badminton tournament, standing courtside with a phone. They want to know the team score, what is being played now, whether they are on next, and how earlier matches ended.

An umpire for each match keeps score on a phone at the court (`/trong-tai/`, shared PIN). The organizer can still correct the sheet by hand.

## Product Purpose

One public link that shows the tournament's progress, results and upcoming matches. Success: nobody has to ask "who's next?" or "what's the score?", and the organizer maintains nothing but the sheet they already have.

## Operating Context

- Source of truth: Google Sheet `18qJdLs-Ssc1MXX0cp9gTB_RwtdJBOoiv8APOJBSgb4U`, first tab, readable by anyone with the link.
- Team format: Bảng A against Bảng B, 14 matches in order: 12 doubles, then 2 singles.
- A match win is worth 3 points to the winning team.

## Capabilities and Constraints

- Players are ranked in tiers S, A, B, C. The sheet's own names for them: "Khó tìm người chơi cùng" (S), "Ừ cũng được" (A), "Oldbie" (B), "Newbie" (C).
- Match categories are the two tiers in the pair: SS, SA, AA, AB, BB, BC, CC, SC, plus Single.
- The current line-ups are marked "Đây là ví dụ" (an example). Names and pairings can change, so nothing about them may be hard-coded.
- A Toàn and Đức have no tier or team yet. Match 10 for Bảng A has an unnamed player ("người nghỉ").
- The sheet's points formula gives Bảng B 3 points for every unplayed match. The site must compute points itself.

- Name: Asahi Championship.
- The "Check" column marks a finished match: score present and unticked = being played; ticked = finished.

Undecided: date, venue, number of courts, match start times, scoring length per match.

## Evidence on Hand

A photo of gold and bronze badminton medals embedded in the sheet. It may be a stock or shop photo; origin not confirmed. No tournament logo or player photos exist. Do not invent them.

## Product Principles

1. The sheet is the only thing anyone maintains.
2. Unplayed is never shown as won or lost.
3. The answer to "who's playing, who's next" comes before anything else.
4. If the sheet can't be reached, say so and keep the last known result.
