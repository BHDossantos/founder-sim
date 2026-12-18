# Releasing Prova to the App Store and Google Play

The app is an offline Capacitor app: `web/` is the same simulator as simulator.bnbglobal.net, bundled
into the binary by `mobile/scripts/build-web.mjs` (Google Fonts swapped for bundled fonts, strict
no-network CSP). It collects no data.

| Store field | Value |
|---|---|
| Bundle ID / package | `net.bnbglobal.prova` |
| Name | Prova: Business Simulator |
| Category | Business (secondary Finance) |
| Price | Free, no in-app purchases |
| Age rating | 4+ / Everyone (no questionable content) |
| App Privacy / Data safety | Data Not Collected / No data collected or shared |

## Only Bruno can do these (one time)

1. App Store Connect: create the app (New App, bundle ID `net.bnbglobal.prova`, SKU `prova`).
   Register the bundle ID first in Certificates, Identifiers & Profiles if it isn't offered.
2. Play Console: create the app (package `net.bnbglobal.prova`). If the developer account is a
   personal one, Google requires a closed test with 12 testers for 14 days before production.
3. Signing: either Xcode/Android Studio on his computer, or add these GitHub secrets for CI later:
   App Store Connect API key (`ASC_API_KEY_JSON`) and Play service account (`PLAY_SERVICE_ACCOUNT_JSON`).
4. Deploy `web/privacy.html` and `web/support.html` to simulator.bnbglobal.net (the store needs both URLs live).
5. Press Submit for review in each console.

## Build (any machine with Node 22, Xcode 16+ / Android Studio)

```sh
cd mobile
npm ci
npm run build:web && npx cap sync
npx cap open ios        # Archive in Xcode, upload to App Store Connect
npx cap open android    # Build > Generate Signed App Bundle, upload to Play
```

## Push listing text and screenshots (one command each)

Screenshots are made by the `Mobile app` workflow and pushed to the `store-screenshots` branch.

```sh
git fetch origin store-screenshots && git worktree add /tmp/shots origin/store-screenshots
mkdir -p store/fastlane/screenshots/en-US
cp /tmp/shots/ios-6.9/*.png /tmp/shots/ipad-13/*.png store/fastlane/screenshots/en-US/
cd store
ASC_API_KEY_JSON=/path/to/asc.json fastlane ios metadata
PLAY_SERVICE_ACCOUNT_JSON=/path/to/play.json fastlane android metadata
```

Play phone screenshots (`/tmp/shots/play-phone/`) and the feature graphic go in
`metadata/android/en-US/images/phoneScreenshots/` and `.../images/featureGraphic.png` before `supply`.

## Signed builds from GitHub (no Mac needed)

`.github/workflows/release.yml` ("Store release build", run by hand from the Actions tab) makes a signed
build and puts it in **TestFlight** and in **Play internal testing**. It never submits for review.
Each run's number becomes the build number, so every run uploads a new build.

Repository secrets it needs, added once (Settings > Secrets and variables > Actions):

| Secret | Where it comes from |
|---|---|
| `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` | App Store Connect > Users and Access > Integrations > App Store Connect API: new key with Admin role; paste the whole .p8 file as `ASC_KEY_P8` |
| `APPLE_TEAM_ID` | developer.apple.com > Membership details |
| `PLAY_SERVICE_ACCOUNT_JSON` | Play Console > Setup > API access: service account with Release permission on this app; paste the JSON key |
| `ANDROID_UPLOAD_KEYSTORE_BASE64` + `_PASSWORD`, `ANDROID_UPLOAD_KEY_ALIAS`, `ANDROID_UPLOAD_KEY_PASSWORD` | An upload key made once with `keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000`, then `base64 -i upload.jks`. Keep the .jks file somewhere safe; Play App Signing holds the real app key. |

Google only accepts API uploads after the first build of a new app has been uploaded once by hand in
Play Console, so the very first Android bundle goes in through the website (download it from the run).
