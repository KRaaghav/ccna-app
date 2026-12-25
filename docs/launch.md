# Launch checklist: App Store and Google Play

**Sending it to people now?** You don’t need any of this. See “Share it with people” in the README: the web app works from a link.

**🧑 = only you can do this.** It needs an account, money, a signature or a public action. Everything else is already done in the repo.

## 0. Already done in the repo ✅
- App name, icon (1024×1024, no transparency), Android adaptive icons and splash screen, set in `app.json`
- Bundle IDs: `com.kraaghav.uplink` for both iOS and Android. Change them before your first build if you want a different ID; they can’t change after publishing.
- `ITSAppUsesNonExemptEncryption: false` (the app only uses standard HTTPS), so App Store Connect won’t ask about export compliance on every build
- Privacy policy page: `docs/privacy.html`
- Disclaimer on the About screen and in the README
- `eas.json` with `preview` and `production` build profiles
- Tests, typecheck, lint and `npx expo-doctor` all pass

## 1. Accounts and costs 🧑
| Step | Cost | Notes |
|---|---|---|
| Apple Developer Program | $99/year | If you’re under 18, a parent or guardian must enroll (as an individual) and add you as a team member. |
| Google Play Console | $25 once | Same: an adult may need to own the account. New personal accounts must run a closed test (currently 12 testers for 14 days) before going public. |
| Expo account | Free | Used for EAS cloud builds; the free tier is enough. |
| Cloudflare + Anthropic | Free tier + usage | Only for the AI features. Set a monthly spend limit in the Anthropic console. |

## 2. Turn on the AI backend 🧑
Follow **README → section 4**: create the KV namespace, store `ANTHROPIC_API_KEY` with `wrangler secret put` (never in a file), then `wrangler deploy`. Then give the production build its URL. It isn’t secret, but `.env` isn’t uploaded to EAS:
```bash
npx eas-cli@latest env:create --name EXPO_PUBLIC_AI_URL --value https://uplink-ai-proxy.<you>.workers.dev --environment production --visibility plaintext
```
Skip this and the app still works fully offline; the AI buttons show a friendly “not set up” message.

## 3. Host the privacy policy 🧑
The repo needs to be on GitHub for this. Create it, push, then go to **Settings → Pages → Deploy from a branch → `main` / `/docs`**. Check that `https://<you>.github.io/ccna-app/privacy.html` loads. The stores need this public address. Inside the app, the policy is its own screen (`src/app/privacy.tsx`), so keep the two in step.

## 4. Build 🧑
```bash
npx eas-cli@latest login
npx eas-cli@latest init                                   # links the project, adds projectId to app.json
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest build --platform android --profile production
```
The first iOS build asks to sign in with your Apple ID and creates the certificates for you.

## 5. Test the real build 🧑
- **iOS:** `npx eas-cli@latest submit --platform ios` uploads to TestFlight. Install it from the TestFlight app.
- **Android:** upload the `.aab` to a **closed testing** track in Play Console and invite your testers.
- On the real build, check:
  - onboarding
  - a quick check
  - a section exam (let the timer run a bit)
  - the full mock exam (start it, then quit, and confirm the "leave" prompt appears)
  - a lab to completion
  - flashcards
  - dark mode
  - the largest text size (Settings → Accessibility → Display & Text Size → Larger Text)
  - VoiceOver on a quiz
  - airplane mode (everything except AI should work)
  - a daily reminder
  - backup export/import

## 6. Store screenshots 🧑
- **iOS:** 6.9" iPhone screenshots (1320×2868 or 1290×2796), at least 3, up to 10. **Android:** at least 2 phone screenshots, plus a 1024×500 feature graphic.
- Take them on your phone after using the app for a few days so the screens show real streaks and progress. Suggested shots:
  1. Home ("Study next", streak week)
  2. A question with the green feedback panel
  3. A section page with topics and the practice exam
  4. A lab with tasks ticking green
  5. The subnet trainer with a worked solution
  6. A flashcard with its "Know it · 1d" button
  7. Progress (readiness ring and chart)
  8. The AI tutor
- Optional: add short captions on top in a free tool. Don’t use Cisco logos or imagery.

## 7. Store listing text (ready to paste)
- **Name:** Uplink: CCNA Study
- **Subtitle (iOS, 30 characters):** Quizzes, subnetting & labs
- **Short description (Android, 80 characters):** Free CCNA 200-301 prep: exams, subnetting, flashcards, IOS labs. No ads.
- **Description:**
  > Study for the CCNA 200-301 faster, and have more fun doing it. Uplink is free, with no ads and no paywall.
  >
  > • 1,148 original practice questions across all 6 exam sections
  > • A practice exam for every section, plus four 100-question timed mock exams, each at three difficulty levels
  > • 36 study topics with key points and quick checks
  > • Subnetting trainer: IPv4, VLSM and IPv6 drills with step-by-step solutions
  > • Spaced-repetition flashcards for ports, commands, acronyms and more
  > • A simulated Cisco IOS command line with 11 guided labs and 10 broken networks to fix
  > • Pip, a built-in helper that answers questions about any topic
  > • Streaks, XP, badges, a daily challenge and a study plan built around your exam date
  > • Works offline (except the AI features), with dark mode and large-text support
  >
  > Made by a student who passed the CCNA.
  > Not affiliated with or endorsed by Cisco. CCNA is a trademark of Cisco Systems.
- **Keywords (iOS, 100 characters):** ccna,cisco exam,networking,subnetting,200-301,it certification,flashcards,ospf,vlan,network+
  (Apple may reject brand terms like "cisco" in keywords. If it does, remove them.)
- **Category:** Education. **Price:** Free.
- **Support URL:** your GitHub repo or Pages site.

## 8. Privacy and ratings forms 🧑
- **Apple App Privacy:** choose **“Data Not Collected”**. Progress stays on the device. The random install ID used for the AI limit isn’t linked to identity or used for tracking, and AI request content isn’t stored. Read Apple’s definitions yourself and answer honestly.
- **Google Data safety:** “No data collected”, the same reasoning. Data is encrypted in transit (HTTPS). Accounts exist only on the device and can be deleted in the app under Settings, Account.
- **Age rating:** 4+ (Apple) / Everyone (IARC questionnaire on Google). The AI chat is limited to networking, but answer the questionnaire’s “user-generated content / chat” questions truthfully.
- **Apple review notes:** “No login required. AI features call our own server; the app works fully offline without them.”

## 9. Submit 🧑
- **iOS:** in App Store Connect, attach the build, fill in the listing, privacy and pricing, then **Submit for Review**. Review usually takes 1–3 days.
- **Android:** after the closed test requirement is met, promote to **Production** and roll out.

## 10. Before every release
- [ ] `npm test`, `npm run typecheck`, `npx expo lint`, `npx expo-doctor` all pass
- [ ] Bump `version` in `app.json` (EAS auto-increments the build number)
- [ ] Test the AI in airplane mode (friendly message) and online
- [ ] Privacy policy URL still loads
