# Okuvu Parish – Mobile App (Android & iOS)

This starter package wraps your HTML file into a **Capacitor** project targeting both **Android** and **iOS**.

## 1. Add your HTML file
Copy your complete HTML file to `www/index.html` (making sure it is not truncated).

## 2. Install dependencies & add native platforms
```bash
npm install
npx cap add android
npx cap add ios
npx cap sync
```

## 3. Build for Android (.apk / .aab)
- Requires **Android Studio** and JDK.
- Run `npx cap open android`.
- In Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)** (or **Generate Signed Bundle / APK** for Play Store release).

## 4. Build for iOS (.ipa / App Store)
- Requires a **Mac** with **Xcode** installed.
- Run `npx cap open ios`.
- In Xcode: select your Apple Developer Team & Signing Certificate, then **Product > Archive** to distribute via TestFlight / App Store.
