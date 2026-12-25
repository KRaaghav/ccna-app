# Uplink: CCNA study app

A free, offline-first mobile app for passing the **Cisco CCNA 200-301**. It has quizzes weighted like the real exam, a subnetting trainer, spaced-repetition flashcards, a simulated Cisco IOS command line with guided labs, and an AI tutor.

No ads and no paywall.

> **Disclaimer:** This app is not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.
> All questions, flashcards and labs in this repo are original.

---

## Features

| Area | What's included |
|---|---|
| **Study** | All 6 exam sections are split into 36 topics. Each topic has key points and a 5-question quick check, and each section has a 25-question, 30-minute practice exam. 1,148 original questions in total: 778 written one by one, and 370 scenarios (subnets, routing tables, spanning tree, access lists) whose answers are worked out by tested code. |
| **Accounts** | Log in with a name and an optional password. Each account has its own progress and settings, so people can share a device. Everything stays on the device: there’s no server and no email. You can also carry on without an account. |
| **Quiet car** | A calm place of its own: a night train window, breathing with the moon, Lantern Sky, or just looking out. Night music, rain or train sounds, or nothing. |
| **Pip’s locker** | 32 things to earn by studying: hats, face and held items, paint colors, and places for Pip to stand. |
| **Practice** | Mock exams A, B, C and D, each at three levels (easier than, like, or harder than the CCNA), plus a random mix. Each is 100 questions in 120 minutes, weighted like the real exam. Also Catch-up quiz, mixed 10/25/50, weak spots, review mistakes, bookmarks and a daily challenge. Question types: single answer, multiple answer, ordering, matching and fill in the blank. |
| **Subnet trainer** | Random IPv4 problems (network, broadcast, first/last host, host count, mask, wildcard), plus VLSM and IPv6 drills (shortening, expanding, EUI-64). Three difficulty levels, an address keypad, a view of the network and host bits, a timer, best times, and a step-by-step worked solution when you miss. |
| **Flashcards** | SM-2 spaced repetition. 308 cards in 15 decks, each with a memory tip on the back, plus a deck made from questions you got wrong. Ports, acronyms and commands can be studied from either side. Swipe right if you know it, left if you're still learning. |
| **Progress** | A strength map of all 36 topics, mastery per section, an accuracy chart, a readiness score, stats and badges. |
| **Habits** | Daily goal, XP and levels, streaks with streak freezes, badges, a study plan built from your exam date, a Pomodoro timer and a daily reminder. |
| **Command line sandbox** | A router and a switch with labelled buttons for Enter, Tab, `?` and the arrow keys, short forms and `show` commands. |
| **Guided labs** | 15 labs with tappable topology diagrams and live auto-checks: first-time setup, VLANs and trunking, inter-VLAN routing, static and floating routes, OSPF, standard and extended ACLs, NAT/PAT, DHCP, port security, SSH, EtherChannel, spanning tree, IPv6, and NTP with logging. |
| **Repair tickets** | 10 broken networks. You get a complaint, use `show` commands to find the cause, and fix it. Closing a ticket explains what was wrong. |
| **Catch-up quiz** | Missed questions come back after 1, 3, 7 and 21 days. The rest of the session comes from the topics that would raise your score most. |
| **Toolbox** | Subnet calculator, binary/decimal/hex converter, wildcard calculator, port lookup, AD table and a searchable cheat sheet. |
| **Search** | One box for every topic, command, port, flashcard and lab. |
| **Pick up where you left off** | Quizzes and exams are saved after every answer, clock included, so closing the app never loses one. |
| **Answer review** | After a quiz, a board shows every question. Tap one to see your answer, the right answer and why. |
| **Help with mistakes** | A wrong answer explains what your choice really means, goes through longer answers part by part, and gives the point from the notes that’s worth remembering. |
| **Music** | Two calm pieces written for the app: one for studying and one for the Quiet car. They play along with your own music, stay silent during exams, and turn off with one tap. |
| **AI tutor** | "Explain this" on every question, a CCNA-only chat with an "explain like I'm 15" option, AI-generated questions for weak topics, and a lab coach that gives hints. Limited to about 20 requests per day. |
| **Your data** | Export and import a backup file, and import your own question files. |

---

## Accounts

Accounts are local (`src/lib/accounts.ts`). Each one is a separate database and settings key. Passwords and recovery codes are stored as salted PBKDF2 hashes. A password keeps other people who use the device out of your account, but the progress file itself isn't encrypted. A forgotten password can only be reset with the recovery code shown when it was set. The first account can take over progress made without one.

## Writing questions

Handwritten questions are in `docs/questions/*.txt`, in a short plain-text format. Turn them into the app's JSON with:

```bash
python3 scripts/build-questions.py m src/data/questions/more.json docs/questions/more-1-2.txt docs/questions/more-3-6.txt
```

## Use it in a browser

```bash
npm run web:app     # builds the web app and serves it at http://localhost:4173
```

- Wide windows get side navigation, two columns and keyboard shortcuts (press `?` to see them). Narrow ones look like the phone app.
- After the first visit it works offline, and the browser can install it as an app.
- Progress is stored in that browser. To move it, use Settings to export and import.
- The browser database only works on `localhost` or an `https://` address. To send it to other people, see “Share it with people” below.


## Share it with people

The web app is the way to give Uplink to others. They open a link: nothing to install, no Expo Go, and your Mac doesn't need to be on.

1. Run `npm run web:build`. It makes a folder called `dist`.
2. Open [app.netlify.com/drop](https://app.netlify.com/drop), sign in with a free account and drag the `dist` folder onto the page.
3. You get an `https://….netlify.app` address. Open it yourself first, then send it.

To update it later, build again and drag the new `dist` folder onto the same site's Deploys page. Keep the same address: progress is saved per address, so a new one starts everyone from zero.

Any other static host works too, if it serves the site from the top of its address (not a subfolder) and sends `index.html` for unknown paths. GitHub Pages project sites use a subfolder, so they don't work as they are.

**iPhone users** should add it to their Home Screen before they start (the first screen shows how). Safari can delete a website's saved progress after a week without a visit.

## 1. Run it on your iPhone

You need a Mac with [Node.js](https://nodejs.org) 22 or newer, and the **Expo Go** app on your iPhone (from the App Store).

```bash
git clone https://github.com/KRaaghav/ccna-app.git
cd ccna-app
npm install
npx expo start
```

**What you should see:** a QR code in the terminal. Open the iPhone **Camera**, point it at the QR code and tap the banner. Expo Go opens Uplink, and the first launch shows the welcome screens.

If the phone can't connect, make sure it's on the same Wi-Fi as your Mac, or run `npx expo start --tunnel`.

Expo Go has to support the same Expo SDK version as this project (SDK 58). If it says the project is incompatible, update Expo Go from the App Store.

### Run the tests

```bash
npm test            # 317 unit tests: subnet math, scoring, SM-2, streaks, quiz builder, IOS parser, every lab and repair ticket, Catch-up quiz, theme contrast, map geometry, lessons, Port Rush, weekly pass, question accuracy
npx expo-doctor     # Expo project health check
npm run typecheck   # TypeScript
npx expo lint       # ESLint
```

---

## 2. Project layout

```
src/
  app/            Screens. Expo Router turns every file into a screen.
    (tabs)/       Home, Study, Labs, Cards, Progress
    section/ topic/  Exam sections and study topics
    quiz.tsx      Runs every quiz mode
    labs/ toolbox/ ...
  theme/          Design system: colors (light/dark), type scale, 4-pt spacing, motion
  components/
    ui/           Reusable building blocks: Text, Button, Card, ListRow, Icon, ProgressRing, Skeleton…
    quiz/         QuestionView and AnswerFeedback
    Terminal.tsx, Topology.tsx, DateField.tsx
  data/
    blueprint.ts  The study map: sections → topics → key points
    questions/    s1.json … s6.json (bundled) and custom.json (yours)
    flashcards.json, labs.ts, tickets.ts, reference.ts
  lib/            Pure logic, all unit-tested (subnet math, SM-2, scoring, IOS simulator, database)
  hooks/          useSettings, useHaptics, useFocusLoad
backend/          Cloudflare Worker AI proxy (holds the API key)
__tests__/        Jest tests
docs/             Design notes, privacy policy, launch checklist
```

The design rules (type scale, touch targets, contrast and haptics) are in [`docs/design.md`](docs/design.md).

**Storage:** questions and progress are stored in SQLite (`expo-sqlite`), and settings in AsyncStorage. Everything stays on the phone. The only network calls are the AI features.

---

## 3. Adding your own questions

There are two ways to add questions:

- **Bundle them with the app:** add them to `src/data/questions/custom.json`. The app copies the question files into its database whenever they change, so edits show up after a reload.
- **Import a file on the phone:** go to **Settings → Import questions (JSON)** and pick a `.json` file. Invalid questions are skipped, and the app tells you why.

A file can be a plain list `[ ... ]` or `{ "questions": [ ... ] }`. Run `npm test` after editing. The tests check every bundled question. To include a question in a topic’s quick check, set `subtopic` to that topic’s exact title from `src/data/blueprint.ts` (for example `"OSPFv2"`).

### Fields

| Field | Required | Notes |
|---|---|---|
| `id` | yes | Unique text, e.g. `"t3-ospf-012"`. Reusing an id overwrites that question. |
| `topic` | yes | `1` Network Fundamentals, `2` Network Access, `3` IP Connectivity, `4` IP Services, `5` Security Fundamentals, `6` Automation & Programmability |
| `subtopic` | yes | Short label, e.g. `"OSPF"` |
| `type` | yes | `"single"`, `"multi"`, `"order"`, `"match"` or `"fill"` |
| `question` | yes | The question text |
| `options` | yes | A list of strings (`[]` for fill-in) |
| `matchTargets` | match only | The right-hand column |
| `answer` | yes | Depends on the type (see below). **Indexes start at 0.** |
| `explanation` | yes | Shown after answering |
| `difficulty` | yes | `1`, `2` or `3` |
| `source` | no | `"original"` (default) or `"ai"` |

### `answer` for each type

```jsonc
// single: index of the right option
{ "type": "single", "options": ["90", "110", "120"], "answer": 1 }

// multi: every right index
{ "type": "multi", "options": ["A", "B", "C", "D"], "answer": [0, 2] }

// order: option indexes in the correct order
{ "type": "order", "options": ["ACK", "SYN", "SYN-ACK"], "answer": [1, 2, 0] }

// match: for each option, the index of its partner in matchTargets
{ "type": "match", "options": ["Router", "Hub"], "matchTargets": ["Layer 1", "Layer 3"], "answer": [1, 0] }

// fill: every accepted answer (case and extra spaces are ignored)
{ "type": "fill", "options": [], "answer": ["show vlan brief", "sh vlan br"] }
```

A complete example:

```json
{
  "id": "t3-101",
  "topic": 3,
  "subtopic": "OSPF",
  "type": "single",
  "question": "Which OSPF state means two routers are fully adjacent?",
  "options": ["2-Way", "ExStart", "Full", "Loading"],
  "answer": 2,
  "explanation": "Full means the databases are synchronized. 2-Way is normal between DROTHERs.",
  "difficulty": 1,
  "source": "original"
}
```

**Keep it original.** Don't copy questions from Boson, Jeremy's IT Lab, Cisco, Pocket Prep or any other paid or copyrighted source.

---

## 4. Deploy the AI backend (free)

The app never contains an API key. It talks to a small **Cloudflare Worker** in `backend/`. The Worker keeps your Anthropic key as a secret, builds every prompt itself, and limits each install to about 20 AI requests per day.

1. Create a free [Cloudflare](https://dash.cloudflare.com/sign-up) account and an [Anthropic API key](https://console.anthropic.com).
2. In a terminal:
   ```bash
   cd backend
   npm install
   npx wrangler login                          # opens the browser
   npx wrangler kv namespace create RATE_LIMIT # copy the "id" it prints
   ```
3. Paste that id into `backend/wrangler.toml`, replacing `REPLACE_WITH_YOUR_KV_NAMESPACE_ID`.
4. Store your key as a secret. It is never written to a file:
   ```bash
   npx wrangler secret put ANTHROPIC_API_KEY   # paste the key when asked
   npx wrangler deploy
   ```
   **What you should see:** a URL like `https://uplink-ai-proxy.<you>.workers.dev`. Opening it in a browser shows `{"ok":true,...}`.
5. Back in the project root, create `.env`. It's git-ignored, so it never gets committed:
   ```bash
   cp .env.example .env
   # then set EXPO_PUBLIC_AI_URL=https://uplink-ai-proxy.<you>.workers.dev
   ```
6. Restart `npx expo start`. "Explain this", the tutor, AI practice and the lab coach now work.

**Limits and cost:** `DAILY_LIMIT` (per install, default 20) and `GLOBAL_DAILY_LIMIT` (whole app, default 2000) are set in `wrangler.toml`. The global cap protects your bill. The model is `claude-haiku-5-5`, which is cheap and fast. Set a monthly spend limit in the Anthropic console too.

**Free tier note:** Cloudflare's free KV tier allows 1,000 writes a day. Each AI request uses 2 writes, so the free tier supports about 500 AI requests a day. The paid Workers plan ($5/month) removes this cap.

**Local backend testing:** copy `backend/.dev.vars.example` to `backend/.dev.vars` (git-ignored), add your key, then run `npm run dev` inside `backend/`.

---

## 5. Publishing

See [`docs/launch.md`](docs/launch.md) for the full checklist: EAS builds, store accounts, screenshots, the privacy policy URL and store listing text.

## Privacy

Accounts exist only on the device, and there are no analytics or ads. Progress never leaves the phone unless you export it. AI requests send only the question text and answers, your chat message or your lab config, plus a random install ID used for the daily limit. Full policy: [`docs/privacy.html`](docs/privacy.html).
