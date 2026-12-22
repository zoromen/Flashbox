# Flashbox Mobile

Flashbox Mobile is a mobile-first AQW art-viewer prototype with a native Android WebView shell and an installable web build. The character showcase works without game assets; the bundled Ruffle player can open local SWF files.

## Run locally

Serve the repository root over HTTP (service workers do not run from `file://`), then open the local address in a browser:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`, then use the browser's **Install app** or **Add to Home screen** action on Android.

## Build the Android app

Open the `android` directory in Android Studio and install Android SDK Platform 35 when prompted. The project uses Android Gradle Plugin 8.9.2 (Gradle 8.11.1). The Gradle build copies the web UI and bundled Ruffle runtime into the app's assets. From the repository root, build a debug APK with:

```sh
gradle -p android :app:assembleDebug
```

The APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Reference APK

The supplied BattleOn Engine 9.3 APK contains a Compose-based Ruffle UI and
`libruffle_android.so` for ARM64, ARMv7, and x86_64. This project follows its
local-SWF/Ruffle approach but embeds the official self-hosted web runtime in a
WebView rather than copying the APK's native libraries or UI implementation.

## Features

- Independent main-hand and off-hand loadouts, including gauntlet weapons.
- Animated pet and battle-pet previews with idle, bounce, and orbit showcase motion.
- Switchable ground rune and aura color.
- Local loadout persistence and offline web app shell.
- Local `.swf` selection and playback through the official Ruffle web runtime.
- Native Android shell with a document picker for SWF files.

The repository contains only the original Windows executable, not its original companion binaries, source code, or AQW art assets. The SWF player can render a user-supplied Flash movie, but the equipment editor is currently a separate illustrative showcase and does not rewrite a SWF's internal assets.
