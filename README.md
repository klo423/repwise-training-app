# Repwise

Repwise is a static, local-first strength log and training companion. Core workout logging, analysis, profile, recovery notes, and coaching work without an account, API key, or network connection. The offline coach is deterministic JavaScript analysis, not a language model.

## Run locally

Open `index.html` directly for offline use. To enable the service-worker app shell on a development machine, run:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The service worker and install manifest require `localhost` or HTTPS. For iPhone home-screen installation, serve the folder from an HTTPS static host, open it in Safari, then choose **Share → Add to Home Screen**. No paid service is required; any static HTTPS hosting works.

## Use Repwise on iPhone

1. For a same-Wi-Fi test, keep this computer running and open `http://192.168.0.107:8765/index.html` in iPhone Safari while the iPhone and computer share the Wi-Fi network.
2. LAN HTTP is a preview. iOS does not treat it as a reliable offline/PWA install origin.
3. For normal use, open the deployed HTTPS app: `https://klo423.github.io/repwise-training-app/`.
4. Open the HTTPS URL in iPhone Safari, tap **Share**, then **Add to Home Screen**.
5. Open Repwise once after installation and let it load completely. Verify the app opens offline, then use Settings → Export backup to keep a copy before changing domains or hosts.

Repwise's Settings page reports whether it is open in standalone mode and provides a share-link control and backup export. `file://`, LAN HTTP, localhost, and HTTPS deployments use separate browser-storage origins. GitHub Pages source: `https://github.com/klo423/repwise-training-app`.

## Storage and privacy

Data remains in browser `localStorage` under `repwise-home-v1`. Existing workout objects and settings are retained; new profile, recovery, coach-note, progression-decision, and active-session fields are additive. Browser storage is isolated by origin, so `file://`, localhost, and an HTTPS deployment do not share data. Use **Export full backup** before changing origins. Import merges new workout records and recovery entries while skipping duplicate workouts; it does not replace existing settings or profile.

The offline coach makes no network requests. **Ask Claude** copies a locally prepared context prompt and opens `https://claude.ai/`; the user must review and paste it manually. Claude's response can be saved only as an unverified note and is never imported as verified training data. The future API provider is disabled.

## Tests

Run the built-in Node tests with:

```sh
node --test tests/ai-engine.test.js
```
