# Tasbeeh Counter Android App

A responsive Tasbeeh/Dhikr counter built with React + TypeScript + Capacitor. The GitHub Actions workflow builds an Android **debug APK** automatically.

## Features
- Every COUNT tap adds exactly one.
- Instant counter display and local auto-save.
- Unlimited personal Tasbeeh entries (add, edit, archive).
- Arabic, transliteration, meaning, category, notes, and optional target.
- Undo last count.
- Reset session with confirmation; session is saved in History.
- Completed sessions and history list.
- Today / 7-day / 30-day / lifetime stats.
- Light/dark theme and optional haptic feedback.
- JSON backup export/import.
- Responsive phone/tablet/desktop UI.

## Important data note
This initial build saves user data locally on the device/browser using Capacitor Preferences and localStorage fallback. It does **not yet implement Firebase login or cloud synchronization**. Firebase SDK/config scaffolding is included, but account-based sync requires additional backend/auth UI and Firestore rules. Do not describe local data as cloud synced. Export a JSON backup before changing devices or uninstalling the app.

## Build APK with GitHub Actions
1. Create a new GitHub repository.
2. Extract this ZIP and upload all files/folders to the repository root (not inside another nested project folder).
3. Commit/push to `main` or `master`.
4. Open the repository's **Actions** tab and select **Build Tasbeeh Counter APK**.
5. Wait for the workflow to finish successfully.
6. Open the completed workflow run, scroll to **Artifacts**, and download `Tasbeeh-Counter-debug-apk`.
7. Extract the artifact ZIP; it contains `app-debug.apk`. Copy it to your Android phone and install it.

The workflow creates a debug APK for testing. For public Play Store distribution, create a signed release APK/AAB and configure signing secrets securely.

## Run locally (optional)
Requires Node.js 20 and Java 17:
```bash
npm install
npm run dev
```

## Firebase cloud sync (future configuration)
Create a Firebase project, enable Authentication providers and Firestore, then add these GitHub Actions repository secrets if you extend the workflow to expose them as Vite build variables:
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

The current app does not sign users in or sync records to Firestore yet; Firebase config alone will not enable cloud sync.

## Repository structure
```text
src/
  App.tsx
  firebase.ts
  main.tsx
  types.ts
  styles.css
.github/workflows/build-apk.yml
capacitor.config.ts
package.json
```
