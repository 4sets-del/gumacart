# SLSU-GumaCart

The campus marketplace for **Southern Luzon State University – Gumaca**. Students and faculty buy, sell, barter and donate items with each other, chat, and meet up on campus.

Only `@slsu.edu.ph` accounts can use the app (admins included), and sellers verify their SLSU ID before posting.

> **Full documentation** (technologies, every feature, backend, how it was built): [`docs/DOCUMENTATION.md`](docs/DOCUMENTATION.md)

## Features

- **Listings:** For Sale, Looking For, Barter, Donate; any number of photos and videos, quantity, condition, campus meet-up spot. New and edited listings are approved by an admin. Listings expire after 30 days and can be renewed.
- **Browse:** Home (from your course, latest), categories, search with sort and filters, "Notify me" search alerts, saved items ❤️ with price-drop alerts, similar items.
- **Chat:** product cards, photos and videos (any number at once), voice messages, quick replies, reactions, replies, read receipts, typing and "Active now", mark an item sold right from the chat.
- **Selling:** reserve an item for one buyer, mark sold (or "sold one" for stock), ratings from buyers who bought from you, "Usually replies within…", stats (views, saves, interested), drafts, share as image.
- **Safety:** SLSU-only accounts, SLSU ID verification to sell / barter / donate, report listings, users and chat messages, block users, bans with appeals, admin panel with insights and feedback.
- **App:** push notifications with per-type settings, light and dark mode, an interactive tour (Settings → App Tour), offline cache.

## Tech stack

| Part | Uses |
|---|---|
| App | Expo SDK 57, React Native 0.86, React 19, React Navigation 7 |
| Backend | Firebase Auth, Firestore, Storage, Cloud Functions (Node 22, region `asia-southeast1`) |
| Builds | EAS Build (`preview` = APK for testing, `production` = Play Store bundle) |
| Push | Expo push service via FCM (`google-services.json`) |

## Project layout

```
App.js                 Root: fonts, theme, auth, error boundary, alerts
navigation/            Tabs + stacks, deep links, notification taps
screens/               One file per screen
components/            Shared UI: Sheet (pop-up forms), AppAlert, ProductCard,
                       CoachMark (tours), KeyboardScrollView, ZoomableImage, ...
context/               AuthContext (user, ban + SLSU checks), ThemeContext
constants/             theme (colors, fonts), listings, school (domain, courses,
                       meet-up spots), privacy policy text
utils/                 Firestore helpers and shared stores (listings, wishlist,
                       search alerts, chat, uploads, notifications)
functions/             Cloud Functions (notifications, moderation, reservations,
                       listing expiry, account cleanup, shared-link pages)
firestore.rules        Firestore security rules
firestore.indexes.json Composite / collection-group indexes
storage.rules          Storage security rules
scripts/               export-privacy.js (writes PRIVACY.md), logo.png, make-icons.sh,
                       make-avatars.sh, remove-phone-numbers.js,
                       check-push.js (read-only: who gets direct pushes),
                       delete-non-slsu.js (removes non-SLSU accounts)
                       demo-data.js (demo students + listings, photos in demo/),
                       reset-data.js (deletes all but admin + demo data)
                       demo-chat.js (plays a demo student in live demos: chats, notifications)
patches/               expo-notifications: notification picture from push data
                       (applied by patch-package on npm install)
hosting/               Firebase Hosting: icon, letter avatars, App Links file
```

## Running it

```bash
npm install
npx expo start --go -c            # then scan the QR code with Expo Go
```

If the phone can't connect:
- Put the phone on the same Wi-Fi as the computer.
- Allow the port through the firewall: `sudo ufw allow from 192.168.0.0/16 to any port 8081 proto tcp`
- Or use a tunnel: `npx expo start --go -c --tunnel`

Expo Go can't show push notifications or the real app icon and splash. Use an APK for those.

## Building an APK

```bash
npx eas-cli build --platform android --profile preview
```

The download link appears when the build finishes (expo.dev → GumaCart → Builds). Version numbers are managed by EAS (`appVersionSource: remote`).

### Building on this computer (free, no monthly limit)

EAS's free plan has a monthly build limit. A local build makes the same APK, signed with the same key (fetched from your Expo account):

```bash
env JAVA_HOME=/usr/lib/jvm/java-17-openjdk ANDROID_HOME=$HOME/Android/Sdk \
  npx eas-cli build --platform android --profile preview --local --output ~/gumacart-apk/gumacart.apk
```

It needs Java 17 (`jdk17-openjdk`) and the Android SDK command-line tools in `~/Android/Sdk`. The first build takes ~25 minutes.

## Push notifications

- The server (`notifyUser` in `functions/index.js`) sends **directly through Firebase** to phones that paired their Firebase token with their Expo token (`fcmFor` on the user doc), and through Expo's push service to the rest (older APKs). Each phone gets one notification.
- Direct pushes are data-only, so the app draws them: one card per chat that updates (`tag`), the sender's round picture, Messenger-style conversation layout for chats. While the app is open, the chat on screen doesn't pop up (`setActiveConversation`).
- These come from a patch to **expo-notifications 57.0.24** (`patches/`, applied on `npm install`), and `package.json → expo.autolinking.android.buildFromSource` makes the build compile it (the package otherwise ships a prebuilt copy, which ignores the patch).
- **If expo-notifications is ever upgraded, the patch has to be redone** for the new version; otherwise the install fails or the notification fixes silently disappear.
- `scripts/check-push.js` (read-only) shows which accounts have paired phones.

## Web version

The same app also runs in a browser at **https://gumacartfinal.web.app** (Expo web / react-native-web), tested in Chrome and Firefox. On a computer (window 1000 px or wider) it has a **desktop layout**: a top navigation bar (search, sections, Post, profile), Home as a wide grid, listings with photos left and details right, Messages in two panes, centred pages for forms and settings, pop-ups as centred dialogs, and a split sign-in page. Phones and narrow windows get the phone design.

```bash
bash scripts/build-web.sh        # builds web-build/ (also runs automatically on deploy)
npx firebase-tools deploy --only hosting
```

- Same accounts, listings and chats as the phone app; everything updates live between them.
- No push notifications on the web (the in-app 🔔 list still works), and no Android-only extras such as the full-gallery picker.
- Listings open at `/item/<id>` in the web version. `/listing/<id>` stays the shared-link page; on a computer its "Open in GumaCart" button opens the web version.
- Web-only code: `utils/layout.js` (`IS_DESKTOP`, widths), `utils/webFrame.js` (page sizing), `navigation/DesktopShell.js` (top bar, centred columns, split sign-in page, chats into Messages), browser login storage in `firebaseConfig.js`, share via the browser in `ProductDetailScreen`. The desktop layout is chosen when the page loads; resizing across 1000 px needs a reload.

## Deploying the backend

```bash
npx firebase-tools deploy --only functions,firestore:rules,firestore:indexes,storage,hosting
```

- Cloud Functions need the Firebase **Blaze** plan. The scheduled ones (reservations, listing expiry) use Cloud Scheduler.
- New indexes take a few minutes to build.
- Shared listing links (`https://gumacartfinal.web.app/listing/<id>`) are pages built by the `listingPage` function (`functions/listingPage.js`), with the item's photo, name and price for link previews. Hosting serves the web version (`web-build/`, built by `scripts/build-web.sh` before each hosting deploy) plus the files in `hosting/`: the icon and letter avatars. `hosting/.well-known/assetlinks.json` lets Android open those links straight in the app; it holds the APK signing fingerprint, so add the Play Store signing fingerprint there when publishing.
- If the deploy asks to delete indexes that aren't in `firestore.indexes.json`, answer **N**.

## Admin

**Admin accounts only moderate.** An account with `role: "admin"` opens straight into the Admin Panel (with Notifications and Settings in its header). Admins can open listings and profiles from reports and reviews to check them, but have no Home, posting, chats, saving, buying or reviewing; the security rules block admin accounts from creating listings, chats and reviews too.

**School year** (Admin Panel → Users): at the start of each school year (from June) an admin taps **Start SY …**. Every student moves up a year (4th year → **Alumni**); faculty are unchanged. Students get a notification and confirm or correct their year level once. Alumni keep their account one more school year (they can finish deals and chat, but can't post); at the next school year they're warned and their account is deleted 30 days later by `deleteExpiredAlumni`, unless they pick a year level again. **Undo** reverts the last run. Server code: `startSchoolYear`, `undoSchoolYear` in `functions/index.js`; state in `config/schoolYear`.

Admins have `role: "admin"` on their `users/{uid}` document; set it in the Firebase console. Admins review SLSU IDs, new listings, reports and appeals in **Profile → Admin Panel**.

## Conventions

- **Colors and fonts** come from `useTheme()` (`constants/theme.js`), never hard-coded, so dark mode works.
- **Pop-up forms** use `components/Sheet.js`.
- **Alerts and confirmations** use `components/AppAlert.js` (`Alert.alert` with the app's styling).
- **Long forms** use `KeyboardScrollView`, so the focused field stays above the keyboard.
- **SLSU domain:** keep `constants/school.js` and `isSlsuEmail()` in `firestore.rules` in sync.
- **Privacy policy:** after editing `constants/privacy.js`, run `npm run privacy` to regenerate `PRIVACY.md`.
- **Logo and icons:** the logo is `scripts/logo.png`. `scripts/make-icons.sh` builds every icon from it (and cuts out `scripts/logo-emblem.png`) (app icon, Android adaptive and themed icons, notification icon, favicon, `hosting/icon.png`).
- **Opening animation:** `screens/SplashScreen.js` plays a 1 second animation (the logo drives in, a ring pulses, the "SLSU-GumaCart" pill pops in, then Buy • Sell • Exchange • Donate one word at a time) while the app loads; the app opens at 1 s, or when loading is done if that takes longer. Android's system splash before it is plain dark green (`app.json`), so there's no jump. Its images (`assets/splash-emblem.png`, the empty `assets/splash-icon.png`) come from `scripts/make-icons.sh`.
