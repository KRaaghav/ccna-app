# Launch checklist

## Costs to know about
- **Apple Developer Program:** $99 per year. You need it to publish on the App Store. If you're under 18, a parent or guardian has to enroll.
- **Google Play Console:** $25, one time.
- **Expo EAS builds:** the free plan includes a limited number of cloud builds each month, which is enough for this app.
- **AI backend:** Cloudflare Workers has a free tier. Anthropic bills per request, so set a monthly spend limit in the Anthropic console.

## 1. Host the privacy policy
1. On GitHub, open the repo's **Settings → Pages**. Under "Build and deployment", choose **Deploy from a branch**, select `main` and the `/docs` folder, then **Save**.
2. After about a minute, `https://kraaghav.github.io/ccna-app/privacy.html` should load. The About screen already links to this address.

## 2. Build with EAS
```bash
npm install -g eas-cli      # or use: npx eas-cli@latest <command>
eas login
eas init                    # links the project and adds the projectId to app.json
```
Set the AI URL for cloud builds. Your `.env` file is git-ignored, so EAS can't see it:
```bash
eas env:create --name EXPO_PUBLIC_AI_URL --value https://uplink-ai-proxy.<you>.workers.dev --environment production --visibility plaintext
```
Then build:
```bash
eas build --platform ios --profile production
eas build --platform android --profile production
eas submit --platform ios      # uploads to App Store Connect / TestFlight
eas submit --platform android
```
Test on TestFlight before submitting for review.

## 3. Screenshots
Required sizes: a 6.9" iPhone (1320×2868 or 1290×2796) for iOS, and at least 2 phone screenshots for Android.
1. Run the app, then answer some questions, finish a lab and build a streak so the screens have real data.
2. Take screenshots on your phone (side button + volume up). Good screens to capture:
   - Home (streak, goal, countdown)
   - A quiz question with feedback showing
   - Subnet trainer with a worked solution
   - Flashcard swipe
   - A guided lab with tasks ticking green
   - Progress (mastery rings and chart)
   - AI tutor chat
3. Take light and dark mode versions, and use whichever look better.

## 4. Store listing text (draft)
**Name:** Uplink: CCNA Study
**Subtitle (iOS, 30 chars):** Quizzes, subnetting & labs
**Short description (Android, 80 chars):** Free CCNA 200-301 prep: quizzes, subnetting trainer, flashcards, IOS labs and AI.

**Description:**
> Study for the CCNA 200-301 faster, and have more fun doing it. Uplink is free, with no ads, no paywall and no account.
>
> • Practice quizzes for all six exam topics, weighted like the real exam, plus a timed 100-question exam
> • Subnetting trainer with IPv4, VLSM and IPv6 drills, timers and step-by-step solutions
> • Spaced-repetition flashcards for ports, commands, acronyms and more
> • A simulated Cisco IOS command line with 11 guided labs that check your config automatically
> • An AI tutor that explains your mistakes in plain English
> • Streaks, XP, badges, a daily challenge and a study plan built around your exam date
> • Works offline (except the AI features)
>
> Made by a student who passed the CCNA.
> Not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.

**Category:** Education
**Age rating:** 4+ / Everyone. The AI chat is limited to networking topics. If the form asks, answer "unrestricted web access: no".
**App Privacy (iOS nutrition label):** select "Data Not Collected". The install ID isn't linked to identity and isn't used for tracking. AI request content isn't stored. Read Apple's definitions yourself to confirm this answer.

## 5. Before you submit
- [ ] `npm test`, `npm run typecheck` and `npx expo lint` all pass
- [ ] AI features work on the production build, and show a friendly message in airplane mode
- [ ] Privacy policy URL is live and entered in both stores
- [ ] The disclaimer appears in the description and on the About screen
- [ ] Bump `version` in `app.json` for each store release
