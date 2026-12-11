# BBC – Beyond Business Community (React Native, Android)

Works with the Flask backend in `../bbc-backend` (see its README).

## Run it
1. Start the backend (`python app.py`) on your PC.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the backend URL (your PC's LAN IP, same Wi-Fi as the phone).
3. `npm install` then `npx expo start`, scan the QR code with Expo Go.
   (Emulator: use `http://10.0.2.2:5000`.)  If Expo Go complains about versions: `npx expo install --fix`

`EXPO_PUBLIC_SHOW_DEMO=1` shows the one-tap demo buttons. Set it to `0` for the real release.

## Build an APK
```bash
npm i -g eas-cli && eas login && eas build:configure
eas build -p android --profile preview
```
Set `EXPO_PUBLIC_API_URL` to your **https** server URL before building a release.

## Where things live
`src/api.js` server calls + image upload · `src/store.js` state synced from the server (refreshes every 5 s) ·
`src/Checkout.js` Razorpay payment page in a WebView · `src/screens/*` all screens · `src/nav.js` navigation.

## Known limits
- Razorpay inside a WebView works for UPI apps and cards. For the smoothest UPI experience later, switch to the native Razorpay SDK (needs an EAS development build instead of Expo Go).
- No push notifications yet (alerts show inside the app). Forgot-password by email is not built yet.
