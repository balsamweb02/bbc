# BBC – Beyond Business Community (full app)

```
bbc-full/
  server/   Flask + SQLite backend
  app/      React Native (Expo) Android app
  start-server.bat / start-server.sh
  start-app.bat
```

## Run it (2 steps, same Wi-Fi for PC and phone)
1. **Start the server:** double-click `start-server.bat` (Windows) or run `./start-server.sh` (Mac/Linux).
   It prints your phone address and writes it into `app/.env` by itself.
2. **Start the app:** double-click `start-app.bat` (or `cd app && npm install && npx expo start`), then scan the QR code with **Expo Go** on your Android phone.

Logins: `member@bbc.demo / demo123` · `admin@bbc.demo / admin123` (or tap the demo buttons on the first screen).
Emulator instead of a phone? Set `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000` in `app/.env`.

## What works (everything below runs on the real server)
- Register with a ₹3,000 demo payment → waits for admin approval → 365-day plan starts on approval
- Member: home, directory, profiles, catalogue, community chat (reply, reactions, photos, @mentions, report), events, learning, announcements, notifications, settings, sleep mode, membership & renewal
- Admin: approvals (new + renewals), members with activity filters, create member (cash/transfer), announcements/events/resources, moderation, payments ledger
- Plans expire automatically; a 10-day in-app reminder is created once
- Photos upload to the server; chat and approvals refresh every 5 seconds
- Server rules: passwords hashed, login tokens, fee fixed on server, payments single-use, members never see others' email/phone

## Deliberately left out (as requested)
SMS reminders · email · forgot password · real payment gateway (payments are a demo confirmation, no money moves).
The payment code is isolated in `server/app.py` (`/api/payments/order` and `/confirm`) so a real gateway can replace it later.

## Test the server
`cd server && python tests/smoke.py`  (41 checks)

## Before real users (when you are ready)
HTTPS hosting (`gunicorn -w 2 app:app` behind nginx), a long random `SECRET_KEY`, a new `ADMIN_PASSWORD`, `SEED_DEMO=0`, `EXPO_PUBLIC_SHOW_DEMO=0`, and `eas build -p android --profile preview` for the APK (use your https URL in `app/.env`).
