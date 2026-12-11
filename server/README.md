# BBC backend (Flask + SQLite)

## Run locally (to test the app on your phone)
```bash
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # then set PUBLIC_URL to your PC's LAN IP, e.g. http://192.168.1.10:5000
python app.py               # http://0.0.0.0:5000
python tests/smoke.py       # 41 end-to-end checks
```
Phone and PC must be on the same Wi-Fi. In the app's `.env` set `EXPO_PUBLIC_API_URL` to the same URL.
Demo data is created on first run (`SEED_DEMO=1`): `member@bbc.demo / demo123`, admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

## What the server enforces (the app can no longer cheat)
- Passwords are hashed; login returns a 30-day token; login attempts are rate-limited.
- Fee (₹3,000) and plan length (365 days) live in `app.py`; the app cannot change them.
- A registration or renewal is accepted only with a **one-time paid transaction id** issued after the gateway signature is verified.
- Members only receive other members' public profile data (never email, phone or payment details).
- Pending, rejected, paused and expired members cannot chat or use member features.
- Admin-only actions (approve, pause, publish, create member, moderation) are checked on every call.
- Plans expire automatically; the 10-day reminder is created once (in-app, plus SMS if Twilio is configured). A background job runs every 6 hours and the check also runs on every app refresh.

## Payments (Razorpay)
1. Create a Razorpay account, copy the Key ID and Secret into `.env`, set `DEV_PAYMENTS=0`.
2. The app opens `PUBLIC_URL/pay/<order>` in a WebView; the server verifies the signature at `/api/payments/verify`.
3. Before going live, add a Razorpay **webhook** (`payment.captured`) so a payment is never lost if the phone loses signal after paying.
With `DEV_PAYMENTS=1` the payment page shows a "Simulate successful payment" button instead (no money moves).

## Deploy (production checklist)
- Use HTTPS (Android release builds block plain `http://`). Example: a small VPS + nginx + Let's Encrypt, running
  `gunicorn -w 2 -b 127.0.0.1:5000 app:app` under systemd. Set `PUBLIC_URL=https://api.yourdomain.com`.
- `SECRET_KEY` long and random, `ADMIN_PASSWORD` changed, `SEED_DEMO=0`, `DEV_PAYMENTS=0`.
- Back up `bbc.db` and the `uploads/` folder daily.
- SQLite is fine for a community of a few thousand members; move to PostgreSQL if it grows beyond that.
- Chat refreshes every 5 seconds by polling. For instant delivery add WebSockets (Flask-SocketIO) and push notifications (Firebase) later.

## API summary
`POST /api/auth/login | /api/auth/register` · `GET /api/state` · `POST /api/payments/order` · `POST /api/me/renew` ·
`POST /api/messages` (+ `/react`, `/report`) · `PUT /api/me` · `POST /api/upload` ·
admin: `/api/admin/members/<id>/decide | renewal | status | deact`, `/api/admin/<anns|events|res>`
