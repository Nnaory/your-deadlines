# Android app (Trusted Web Activity)

The Android app is the live site (`https://your-deadlines.vercel.app`) shown full screen in Chrome, packed as an APK with
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap). Plan: `docs/V1_3_PLAN.md` section 4.

- The app loads the live site, so a web release reaches the app **without a new APK**. A new APK is needed only when the
  icon, name, colors, or package settings change.
- Only `twa-manifest.json` and this file are in git. The generated Android project and the APK are build output (ignored).
- Package id `app.vercel.your_deadlines.twa` (permanent after the first release). Host `your-deadlines.vercel.app`.

## One-time setup (already done on the owner's machine)

Tools live in `C:\Users\<you>\.bubblewrap` (not in the repository):

| Tool | Version used | Where |
|---|---|---|
| Node.js | 26.x (Bubblewrap needs 18 or newer) | system |
| JDK (Microsoft OpenJDK) | 17.0.21 | `.bubblewrap\jdk\jdk-17.0.21.1+2` |
| Android command-line tools | 11076708 | `.bubblewrap\android_sdk` |
| Bubblewrap CLI | `@bubblewrap/cli` through `npx` (no global install) | npm cache |

`.bubblewrap\config.json` tells Bubblewrap where the JDK and the SDK are:

```json
{ "jdkPath": "C:\\Users\\<you>\\.bubblewrap\\jdk\\jdk-17.0.21.1+2", "androidSdkPath": "C:\\Users\\<you>\\.bubblewrap\\android_sdk" }
```

## Signing key (owner only)

The key signs every update. **Lose it and installed apps cannot be updated** (a new key means a new package id and a reinstall).

1. Keep it **outside the repository and outside Vercel**: `D:\StorageUtama\Coding\assets\keys\your-deadlines.keystore` (the path in `twa-manifest.json`).
2. Back it up in two places (a password manager and an offline drive).
3. The password is never written in code, docs, chat, or logs. `.gitignore` also blocks `*.keystore`, `*.jks`, `*.p12`, `*.pfx`.

The key exists (made on 2026-12-21, alias `your-deadlines`, RSA 2048, valid 10000 days). SHA-256 fingerprint (public, already in `assetlinks.json`):
`52:2C:4C:E1:C2:8E:F0:F3:97:F3:AE:9E:19:1F:DC:FC:F5:E9:84:12:78:7C:78:4C:EB:09:A3:7C:D1:36:ED:E7`.
**Do not make a new key, change the alias, or edit the fingerprint without the owner's approval.** Keep a second copy of the file somewhere safe; the password is only with the owner.

For the record, the key was made with the command below (the owner typed the passwords). Do not run it again: a new key means a new fingerprint and a reinstall for everyone.

```powershell
keytool -genkeypair -v -keystore D:\StorageUtama\Coding\assets\keys\your-deadlines.keystore -alias your-deadlines -keyalg RSA -keysize 2048 -validity 10000
```

To read the fingerprint again (not a secret; this prints only that line, and `keytool` asks for the password):

```powershell
keytool -list -v -keystore D:\StorageUtama\Coding\assets\keys\your-deadlines.keystore -alias your-deadlines | Select-String "SHA256"
```

## Digital Asset Links

`public/.well-known/assetlinks.json` ties the site to the app (package id and the fingerprint above). Without a matching fingerprint the app shows a browser address bar.
It must be public and answer JSON without a redirect (`src/proxy.ts` leaves `/.well-known` out of the matcher). Deploy it (push to `main`) **before** testing the APK. Check: `https://your-deadlines.vercel.app/.well-known/assetlinks.json` answers 200 with the JSON.

## Build

The owner runs this in their own terminal and types the passwords when Bubblewrap asks (an agent never sees them). The first build also downloads the Android libraries (a few hundred MB):

```powershell
cd twa
.\build.ps1
```

`build.ps1` sets up JDK and PATH, runs `bubblewrap update --skipVersionUpgrade` (creates the Android project from the manifest and keeps `appVersionCode`), then `bubblewrap build`, then prints the signer's SHA-256 (it must equal the fingerprint above) and the SHA-256 of the APK.
Without `--skipVersionUpgrade`, `update` asks for a new version name and raises `appVersionCode` by one; use that only for a real new release. Bubblewrap needs `minSdkVersion` 24 or higher.

Result: `app-release-signed.apk` (install on the phone) and `app-release-bundle.aab` (only for Play Store, not used). SHA-256 of the APK for the release notes: `Get-FileHash app-release-signed.apk -Algorithm SHA256`.

## Install on the phone

1. Copy `app-release-signed.apk` to the phone, or `adb install app-release-signed.apk`.
2. Android asks to allow installs from this source ("install unknown apps"). Allow it for the app you opened the file with.
3. Google Play Protect may warn about an app from outside the store. Choose "Install anyway" (the app is built from this repository).
4. Chrome must be installed on the phone (the app runs the site in Chrome).

## Updating

- Web changes: nothing to do, the app shows the live site.
- Changed icon, name, colors, or settings: raise `appVersionCode` (and `appVersionName`) in `twa-manifest.json`, then `update` and `build` again, and publish the new APK.
