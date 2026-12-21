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
| Haptics | Use system patterns by their meaning; be consistent; complement visuals; avoid overuse; make optional | Success/error only for answer outcomes; light impact for primary buttons; selection for choices and toggles; a Settings switch turns them off |
| Loading | Show something immediately; communicate progress | Skeleton placeholders on every screen that loads data |
| Tab bars | For navigation only; always visible; labels under icons; no hidden tabs | Five labeled tabs; outline icon when inactive, solid when active |
| Dark Mode | Respect the system setting; dark colors are not inversions | Default theme is "System"; the dark palette is tuned separately |

## Patterns borrowed from study apps

- **Pocket Prep:** the explanation appears right after each answer; named modes (Question of the Day → Daily challenge, Missed Questions → Review mistakes, Weakest Subject → Weak spots); a per-topic weak-area breakdown; a single "Study next" recommendation on Home.
- **Duolingo:** streak-at-risk state on Home; a bottom feedback panel that slides up in green or red with a Continue button; a consistent header layout across tabs; whitespace instead of heavy borders; a celebration screen after finishing.
- **Anki:** grade buttons show the next review interval ("Again · 1m", "Good · 1d", "Easy · 4d"); the algorithm stays out of sight.
- **Quizlet:** flip and swipe flashcards (their feature page was not reachable, so this is from general knowledge of the pattern).

## Design system

- **One accent color:** indigo. Topic colors are used only for small dots, rings and charts.
- **Spacing:** a 4-point grid (4, 8, 12, 16, 20, 24, 32, 40, 48).
- **Radius:** 8 for small controls, 12 for inputs, 16 for cards, 24 for sheets, and pills for chips.
- **Elevation:** flat cards with a subtle border in light mode and a lighter surface in dark mode. No heavy shadows.
- **Icons:** Heroicons v2. Outline when inactive, solid when active or selected; 24pt in tabs and lists, 20pt inline.
