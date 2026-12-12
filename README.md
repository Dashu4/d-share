# D share

Fast, zero-dependency LAN file sharing between **Android 6+ phones** and **PCs** — extracted and rebuilt from the Direct Share feature of [sudiptacmd/homedroid](https://github.com/sudiptacmd/homedroid).

## Features
- **Instant QR Share:** Choose up to **32 files** and click any file to generate a scannable **QR code + direct download link** (`http://<lan-ip>:8800/d/<token>`).
- **Multi-file Streaming ZIP:** Share a whole batch as one uncompressed (`STORE`) streaming `.zip` for maximum Wi-Fi speed.
- **Phone-to-Phone Auto Discovery:** Android phones running **D share** automatically discover each other on the same Wi-Fi via UDP beacons (port `8801`) and show **real phone model names** (e.g., `Samsung SM-S911B`, `Pixel 8`).
- **Highlighted PC Receive Button:** Opening `http://<phone-ip>:8800/share/` on a PC highlights phone devices with **`Accept incoming file from "<deviceName>"`** — one click connects and enables auto-receive.
- **Android Share Menu:** Share single or multiple files from Gallery, Files, or any app straight into **D share**.
- **Compact Live Throughput Sparkline:** Windows Task Manager–style real-time `Send` / `Receive` bitrate indicator.
- **Full-Screen Transfer Complete Modal:** Displays file name, size, speed, and time taken with an **OK** button on both sender and receiver sides.
- **Up to 10 GiB** file support over LAN HTTP / Quick Share.
- **No dashboard password required** for LAN device discovery.

## Download Android APK
Grab the latest **`D-share.apk`** (`minSdk 23` / Android 6.0+, `targetSdk 35`) from the [Releases](https://github.com/Dashu4/d-share/releases) page.

## Run PC / Web Server
Requires Node.js 18+ (zero `npm install` dependencies):

```bash
npm start
```

Open the printed `http://<lan-ip>:8800/share/` URL on any device on the same LAN.

## Run Tests
```bash
npm test
```

## Build Android APK
From `android/` on Windows (with JDK 17 + Android SDK API 35 / build-tools 35.0.0):

```powershell
.\build.ps1
```

## Repository Structure
- `server.js`, `lib/`, `public/`, `tests/` — Standalone Node.js Direct Share & Quick Share server + web UI
- `android/` — Lightweight pure-Java Android app (`com.dshare.app`) with embedded LAN server on port `8800`, UDP discovery on port `8801`, `MediaStore.Downloads` saving, and Android Share menu integration
