# Uplink design notes

This file records the research behind Uplink's design and the rules every screen follows. Ideas were borrowed from other apps; no assets, text or content were copied.

## What Apple's Human Interface Guidelines require

From Apple's Typography, Accessibility, Haptics, Motion, Loading, Tab bars and Dark Mode pages:

| Topic | Rule | How Uplink applies it |
|---|---|---|
| Type scale (iOS "Large", the default) | Large Title 34/41, Title 1 28/34, Title 2 22/28, Title 3 20/25, Headline 17/22 semibold, Body 17/22, Callout 16/21, Subhead 15/20, Footnote 13/18, Caption 1 12/16, Caption 2 11/13 | `src/theme/typography.ts` uses the same sizes and line heights |
| Minimum text | Default 17pt, minimum 11pt | Nothing smaller than 12pt; body text is 17pt |
| Larger text | Support enlarging text by at least 200% | System font scaling is on everywhere; text is capped at 2× only where a layout would break |
| Touch targets | 44×44pt default, 28×28pt minimum | Every pressable is at least 44pt tall or has a `hitSlop` that reaches 44pt |
| Contrast | 4.5:1 for text up to 17pt; 3:1 for 18pt+ or bold | Every theme color pair is checked by a unit test (`theme-test.ts`) |
| Motion | Purposeful, brief, cancellable, optional; avoid motion on frequent interactions; honor Reduce Motion | Springs under 300ms; entrance animations only on screen changes and results; Reduce Motion turns them off |
| Haptics | Use system patterns by their meaning; be consistent; complement visuals; avoid overuse; make optional | Outcomes only: graded answers and finished work. Taps never vibrate; a Settings switch turns the rest off |
| Loading | Show something immediately; communicate progress | Skeleton placeholders on every screen that loads data |
| Tab bars | For navigation only; always visible; labels under icons; no hidden tabs | Five labeled tabs; outline icon when inactive, solid when active |
| Dark Mode | Respect the system setting; dark colors are not inversions | Default theme is "System"; the dark palette is tuned separately |

## Patterns borrowed from study apps

- **Pocket Prep:** the explanation appears right after each answer; named modes (Question of the Day → Daily challenge, Missed Questions → Review mistakes, Weakest Subject → Weak spots); a per-topic weak-area breakdown; a single "Study next" recommendation on Home.
- **Duolingo:** streak-at-risk state on Home; a bottom feedback panel that slides up in green or red with a Continue button; a consistent header layout across tabs; whitespace instead of heavy borders; a celebration screen after finishing.
- **Anki:** grade buttons show the next review interval ("Again · 1m", "Good · 1d", "Easy · 4d"); the algorithm stays out of sight.
- **Quizlet:** flip and swipe flashcards (their feature page was not reachable, so this is from general knowledge of the pattern).

## Design system: the line map

The exam is drawn as a transit map. Each of the six sections is a line, each topic is a stop, and every line ends at Exam day. The Labs tab is an equipment rack.

- **Type:** Overpass, a typeface drawn from highway signs. `Txt` picks the family from the weight; monospace is only for CLI text.
- **Color:** navy ink, a yellow call-to-action, and one color per section (`topics`). Text in a section color uses `topicsInk`, which passes WCAG AA. Color never carries meaning on its own.
- **Raised surfaces:** buttons, answers and tappable cards sit on a darker bottom edge and sink when pressed. Flat cards aren't tappable.
- **Icons:** solid Heroicons on colored tiles. Thin glyphs (check, arrows) use a thick stroke to match.
- **Labels:** sentence case, no all-caps labels.
- **Spacing:** a 4-point grid. **Radius:** 8, 12, 16.

## Screens

- **Home:** one thing to do next, the streak fire, then every way to study in one grid, today’s goals, the map, planning help and a place to rest. Nothing else. A new feature belongs in a tab, not here.
- **Study:** three parts: Lessons (every section opens to its topics), Quizzes and Exams. The part lives in the address (`?view=`), so other screens can link to it.
- **Lesson ride** (`ride/[id]`): key points one at a time in the dark, with bank questions at the stations. Finishing a ride earns XP; only the quick check marks a stop as passed.
- **Labs:** three parts: Guided (the rack), Fix it (repair tickets) and Tools (drills, sandbox and calculators).
- **A lab** (`labs/[id]`): a blueprint of the network over a rack holding the task list and the console. The next task sits right above the prompt. Tap a device on the blueprint to open its console. When every task passes, the links turn green, traffic flows and the devices come online.
- **Repair tickets** (`tickets`): complaints on paper tickets with a red strip, green once fixed. A ticket describes symptoms only. The bench never hints at the cause until you ask, and it explains the fault once it's closed.
- **Lab buttons:** every button says in words what it does, never a bare symbol. Terminal keys name the real key underneath (“Finish word”, Tab key). A button that would do nothing is switched off. Help rows say what will happen, and anything that clears work asks first.
- **Terminal:** wide tables scroll sideways. Never wrap a table, because the columns stop lining up.
- **Catch-up quiz:** first under Study, Quizzes. Home suggests it when five or more missed questions are due.
- **Subnet trainer:** its own keypad, the address split into network and host bits (only when asked), and a picture of the block after each answer. VLSM answers show the range carved up to scale.
- **Intro:** the map draws itself, you plug SSH into its port, then light your flame. The steps are stops on a line.
- **Cards:** decks are grouped rows with what’s waiting in each. The back of a card has the answer and one memory tip that adds something, never the answer again in other words.
- **Wrong answers:** say what the choice you made really is before anything else. Longer answers are marked part by part. Never scold.
- **Music:** original pieces only, no vocals, quiet enough to read over. Silent in exams. It never interrupts the person's own music, and Home always has the off button.
- **Progress:** three parts: Overview (readiness, numbers, results), Topics (what you know) and Rewards (streak, weekly pass, badges, locker).
- **Pip's locker:** gear is unlocked only by studying. Nothing can be bought. Five slots: hat, face, held, paint, place. Every locked item says exactly how to earn it.
- **Quiet car:** always night, in light and dark mode. Things fade slowly, nothing counts down at you, the sound choice is one tap away, and no button is urgent. With reduced motion on, the view stands still.
- **Mock exams:** A to D are fixed sets, so scores can be compared. Easier exams never count toward readiness.
- **Wide windows:** from 1000 px the tab bar becomes a transit line down the side, and every tab uses two columns. Other pages stop at 760 px.
- **Color:** the six colors are everywhere, always solid, never as gradients. Each tab owns one (Home blue, Study red, Labs green, Cards orange, Progress purple) for its header and tab icon. The study tiles use the color of the tab they open. List icons sit on colored tiles, and neighbors never match. On the map and in lessons a color means its exam section, always with the section’s name. The next step is yellow.
- **Web dialogs:** `showAlert` draws the app's own dialog, never the browser's.

## Motion and feedback

- **Flame** (`Flame.tsx`, stages in `lib/flame.ts`): always burning, even at a 0-day streak. It grows at 1, 3, 7, 14, 30 and 100 days, with more sparks, side flames and glow, and ends as blue fire. It burns lower until you study that day. It always sits on the dark ember panel so it stands out.
- **Streak celebration:** once a day, after the first study session. Badges and clean sweeps get their own full-screen moment.
- **Pip reacts:** hops when you're right, frowns when you miss, blinks when idle.
- **Quiz line:** each answer stamps a stop; two or more right in a row shows a combo.
- **Haptics:** only when something is decided. One soft tap for a right answer, a firmer one for a wrong answer, and a success buzz for finishing or earning something (at most one every 6 seconds). Buttons, tabs, choices, typing, card flips and scrolling never vibrate. The breathing exercise ticks at each step, because your eyes may be closed.
- **Reduce Motion** turns off looping animation, confetti and count-ups.

## Study plan, focus timer, chat and toolbox

- The study plan is a line: each week is a stop, and the last stop is exam day.
- The focus timer is a loop line. The train goes round once per block.
- Screens with a dark top use `LightStatusBar`, so the clock and battery stay readable.
- Answer choices are mixed every time a question is shown. Never rely on their order in the JSON.
- Flashcards you've never seen are "new", not "due". A session shows due reviews first, then a few new cards.
- Results use the dark hero: a big score, a train on a line and the target. Below it, the sections weakest first, then the answer board.
- Flashcards have a band in their deck's color. The grade buttons only show after the card is flipped.
- Topic screens open with a band in the section's line color.
- **Yellow means "do this next".** It's for the main button and the train, never a whole panel.
- **Screens open ready.** Lists and cards don't fade or slide in. Only things that change are animated.
- **Wording:** calm and direct. No exclamation marks in feedback, and Pip answers like a helpful tutor.
