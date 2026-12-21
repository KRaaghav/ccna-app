# Project: CCNA Study App (working name: Uplink)

The original product spec. Phases are built in order; see README for status.

## Goal
An app people open every day because it makes studying faster and less boring. Good enough to publish on the App Store and Google Play and to show on college applications.

## Tech stack
- React Native + Expo (managed workflow), TypeScript, Expo Router
- Local storage: expo-sqlite for questions and progress, AsyncStorage for settings
- Works fully offline except the AI features
- AI: Anthropic Claude API, model "claude-haiku-5-5", called ONLY through a small backend proxy (Cloudflare Workers). The API key lives in the backend's secret settings, never in the app or in git.
- Developed on a Mac, tested on iPhone with Expo Go

## Phase 1: Core study app
1. Home screen: today's goal, streak, XP, "Continue studying" button, exam countdown
2. Practice quizzes by the 6 CCNA 200-301 topics, with official weights: Network Fundamentals 20%, Network Access 20%, IP Connectivity 25%, IP Services 10%, Security Fundamentals 15%, Automation and Programmability 10%
   - Modes: single topic, mixed (10/25/50), timed full exam (100 questions, 120 min, weighted by topic), "Review mistakes", "Bookmarked only"
   - Types: single answer, multiple answer, drag-to-order, matching, fill in the blank
   - After each answer: right/wrong, correct answer, short explanation, bookmark button
   - Results: score, time, per-topic breakdown, missed questions list
3. Subnetting trainer: random IPv4 problems (network, broadcast, first/last host, host count, mask, wildcard mask), VLSM and IPv6 shortening/EUI-64 drills; easy/medium/hard; timer and best times; step-by-step worked solution when wrong. Unit tests for all the subnet math.
4. Flashcards with spaced repetition (SM-2 style): ports and protocols, OSI/TCP-IP, show commands, acronyms, admin distances, key terms. Swipe "know it" / "still learning".
5. Progress: per-topic mastery rings, accuracy over time chart, questions answered, streaks, readiness score from recent full exams
6. Settings: dark/light/system theme, daily reminder notification, reset progress (with confirm), about page with disclaimer

## Phase 2: Make it addictive (in a good way)
7. Daily challenge: 5 mixed questions + 1 subnet problem every day
8. XP, levels, streak freezes and badges (first full exam, 7-day streak, 100 subnets, topic mastered)
9. Weak-spot mode: builds a quiz from the lowest-scoring topics and most-missed questions
10. Study plan: from exam date and hours per week, a week-by-week plan that adjusts to progress
11. Pomodoro study timer that logs study time

## Phase 3: Hands-on practice
12. Cisco IOS command simulator with tab-complete hints and "?" help that checks config against a goal
13. Guided labs with topology diagram, goal, hints and auto-check: VLANs and trunking, inter-VLAN routing, static routes, single-area OSPF, standard and extended ACLs, NAT/PAT, DHCP, port security, SSH setup, EtherChannel
14. Toolbox: subnet calculator, binary/decimal/hex converter, wildcard mask calculator, port and protocol lookup, admin distance table, searchable cheat sheet

## Phase 4: AI tutor
15. "Explain this" on every question
16. Ask the tutor: chat for CCNA questions, "explain like I'm 15" toggle, stays on topic, says when unsure
17. AI-generated practice for weak topics, labeled "AI-made", reportable
18. Lab coach: hints from the current config without giving the full answer
19. About 20 AI requests per user per day enforced by the backend; friendly limit message; the app works if the AI is down

## Phase 5: Polish and launch prep
20. Onboarding: 3 short screens, exam date, 10-question placement quiz
21. Accessibility: large text, screen reader labels, good contrast; haptics on answers
22. App icon, splash screen, store screenshots, privacy policy page
23. Export/import of progress as a file

## Rules
- All questions, flashcards and labs must be original. Never copy from Boson, Jeremy's IT Lab, Cisco, Pocket Prep or any other paid or copyrighted source.
- No Cisco logo or branding. Disclaimer on the About page and README: "This app is not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems."
- Free: no ads, no paywall, no account. No personal data collected; AI requests send only question text.
- Never put API keys in the app or git.

## Design
Clean and modern: one strong accent color, rounded cards, big readable text, smooth simple animations, works on small and large phones, great in dark mode.
