"""BBC – Beyond Business Community backend (Flask + SQLite).
Run:  pip install -r requirements.txt && python app.py
"""
import json, os, re, socket, sqlite3, time, uuid, logging
from datetime import datetime, timedelta
from functools import wraps

import jwt
from flask import Flask, g, jsonify, request, send_from_directory, abort
from werkzeug.security import generate_password_hash, check_password_hash

# ---------------------------------------------------------------- config
def env(k, d=''):
    return os.environ.get(k, d)

try:  # tiny .env loader (no extra dependency)
    for line in open('.env'):
        if '=' in line and not line.strip().startswith('#'):
            k, v = line.split('=', 1)
            os.environ.setdefault(k.strip(), v.split('#')[0].strip())
except FileNotFoundError:
    pass

SECRET = env('SECRET_KEY', 'bbc-local-secret-change-before-going-live')
DB_PATH = env('DB_PATH', 'bbc.db')
FEE, DAYS, REMIND_DAYS = 3000, 365, 10          # business rules live HERE, not in the app
DAY = 86400000
UPLOADS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
os.makedirs(UPLOADS, exist_ok=True)
IND = ['Retail','Sales','Developer','Designer','Technology','Marketing','Consulting','Finance','Education','Healthcare','Real Estate','Trading','Freelancer','Manufacturing','Logistics','Food & Catering','Organic Food & Agriculture','Tailoring & Apparel','Textiles & Handloom','Home Interiors & Furnishing','Cleaning & Facility Services','Events & Photography','Gardening & Landscaping','Vehicle Care & Maintenance','Childcare & Learning','Other']

app = Flask(__name__)
app.config['MAX_CONTENT_LENGTH'] = 4 * 1024 * 1024
log = logging.getLogger('bbc'); logging.basicConfig(level=logging.INFO)
ms = lambda: int(time.time() * 1000)

# ---------------------------------------------------------------- database
SCHEMA = """
CREATE TABLE IF NOT EXISTS members(
 id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, biz TEXT, desig TEXT, ind TEXT, loc TEXT, desc TEXT,
 services TEXT DEFAULT '[]', offer TEXT DEFAULT '', need TEXT DEFAULT '', cat TEXT DEFAULT '[]', img TEXT DEFAULT '',
 email TEXT UNIQUE COLLATE NOCASE, phone TEXT DEFAULT '', status TEXT DEFAULT 'pending', role TEXT DEFAULT 'Member',
 visible INTEGER DEFAULT 1, since TEXT, pw_hash TEXT, sleep INTEGER DEFAULT 0, deact INTEGER DEFAULT 0, last_active INTEGER DEFAULT 0,
 plan_amt INTEGER, plan_start INTEGER, plan_end INTEGER, plan_txn TEXT, plan_method TEXT, plan_ref TEXT, pay_status TEXT,
 paid_on INTEGER, renew_pending INTEGER DEFAULT 0, remind INTEGER DEFAULT 0, pref TEXT DEFAULT '{"ann":true,"events":true,"msgs":true}');
CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY AUTOINCREMENT, by INTEGER, ts INTEGER, ty TEXT, tx TEXT, img TEXT, rp INTEGER DEFAULT 0, re TEXT DEFAULT '{}', rep INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS anns(id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, b TEXT, d TEXT, status TEXT);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, date TEXT, time TEXT, loc TEXT, mode TEXT, link TEXT, desc TEXT, poster TEXT, status TEXT, regs TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS res(id INTEGER PRIMARY KEY AUTOINCREMENT, t TEXT, ty TEXT, cat TEXT, d TEXT, link TEXT, status TEXT);
CREATE TABLE IF NOT EXISTS notifs(id INTEGER PRIMARY KEY AUTOINCREMENT, for_id INTEGER, ty TEXT, t TEXT, x TEXT, ts INTEGER, read INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY AUTOINCREMENT, member_id INTEGER, type TEXT, txn TEXT UNIQUE, order_id TEXT UNIQUE,
 gw_payment_id TEXT, method TEXT, ref TEXT, amt INTEGER, paid_on INTEGER, status TEXT);
CREATE TABLE IF NOT EXISTS log(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, t TEXT);
"""

def get_db():
    if 'db' not in g:
        g.db = sqlite3.connect(DB_PATH); g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def close_db(_):
    d = g.pop('db', None)
    if d: d.commit(); d.close()

def raw_db():
    c = sqlite3.connect(DB_PATH); c.row_factory = sqlite3.Row; return c

def q(sql, *a): return get_db().execute(sql, a).fetchall()
def q1(sql, *a): return get_db().execute(sql, a).fetchone()
def run(sql, *a): return get_db().execute(sql, a)

# ---------------------------------------------------------------- helpers
def err(msg, code=400): return jsonify({'error': msg}), code

def notify(db, ty, t, x, for_id):
    db.execute('INSERT INTO notifs(for_id,ty,t,x,ts) VALUES(?,?,?,?,?)', (for_id, ty, t, x, ms()))

def notify_all_members(db, ty, t, x):
    for r in db.execute("SELECT id FROM members WHERE status='approved' AND role='Member'").fetchall():
        notify(db, ty, t, x, r['id'])

def notify_admins(db, ty, t, x):
    for r in db.execute("SELECT id FROM members WHERE role='BBC Skin Admin'").fetchall():
        notify(db, ty, t, x, r['id'])

def log_it(db, t): db.execute('INSERT INTO log(ts,t) VALUES(?,?)', (ms(), t))

def plan_json(r):
    if not r['plan_txn'] and not r['plan_end']: return None
    return {'amt': r['plan_amt'], 'days': DAYS, 'start': r['plan_start'], 'end': r['plan_end'], 'txn': r['plan_txn'],
            'method': r['plan_method'], 'ref': r['plan_ref'] or '', 'payStatus': r['pay_status'], 'paidOn': r['paid_on'],
            'renewPending': bool(r['renew_pending'])}

def member_json(r, full):
    m = {'id': r['id'], 'name': r['name'], 'biz': r['biz'], 'desig': r['desig'], 'ind': r['ind'], 'loc': r['loc'], 'desc': r['desc'],
         'services': json.loads(r['services']), 'offer': r['offer'], 'need': r['need'], 'cat': json.loads(r['cat']), 'img': r['img'],
         'status': r['status'], 'role': r['role'], 'visible': bool(r['visible']), 'since': r['since'], 'sleep': bool(r['sleep']),
         'deact': bool(r['deact']), 'lastActive': r['last_active']}
    if full:
        m.update({'email': r['email'], 'phone': r['phone'], 'plan': plan_json(r)})
    return m

def start_plan(db, mid, extend):
    r = db.execute('SELECT * FROM members WHERE id=?', (mid,)).fetchone(); now = ms()
    base = r['plan_end'] if extend and r['plan_end'] and r['plan_end'] > now else now
    start = r['plan_start'] if extend and r['plan_start'] else now
    db.execute("UPDATE members SET plan_start=?, plan_end=?, pay_status='verified', renew_pending=0, remind=0 WHERE id=?", (start, base + DAYS * DAY, mid))

def maintenance(db):
    """Expire plans and create the 10-day in-app reminder. Safe to run any number of times."""
    now = ms()
    for r in db.execute("SELECT * FROM members WHERE role='Member' AND status='approved' AND plan_end IS NOT NULL AND plan_end<?", (now,)).fetchall():
        db.execute("UPDATE members SET status='expired' WHERE id=?", (r['id'],))
        notify(db, 'plan', 'Membership expired', 'Renew your BBC Annual Membership to continue.', r['id'])
    for r in db.execute("SELECT * FROM members WHERE role='Member' AND status='approved' AND remind=0 AND plan_end IS NOT NULL AND plan_end>=? AND plan_end<?", (now, now + REMIND_DAYS * DAY)).fetchall():
        left = max(1, -(-(r['plan_end'] - now) // DAY))
        db.execute('UPDATE members SET remind=1 WHERE id=?', (r['id'],))
        notify(db, 'plan', 'Membership expiring soon', f'Your plan expires in {left} day(s). Renew from My membership.', r['id'])
    db.commit()

# ---------------------------------------------------------------- auth
def make_token(mid): return jwt.encode({'sub': str(mid), 'exp': datetime.utcnow() + timedelta(days=30)}, SECRET, algorithm='HS256')

def current():
    h = request.headers.get('Authorization', '')
    if not h.startswith('Bearer '): return None
    try: mid = int(jwt.decode(h[7:], SECRET, algorithms=['HS256'])['sub'])
    except Exception: return None
    return q1('SELECT * FROM members WHERE id=?', mid)

def auth(admin=False, active=True):
    """active=True: must be an approved, unexpired member (or admin)."""
    def deco(f):
        @wraps(f)
        def w(*a, **k):
            u = current()
            if not u: return err('Please log in again', 401)
            isad = u['role'] == 'BBC Skin Admin'
            if admin and not isad: return err('Admin only', 403)
            if active and not isad and u['status'] != 'approved': return err('Your membership is not active', 403)
            g.user = u; g.admin = isad
            return f(*a, **k)
        return w
    return deco

_tries = {}
def throttled(key, limit=10, window=300):
    now = time.time(); L = [t for t in _tries.get(key, []) if now - t < window]; _tries[key] = L
    if len(L) >= limit: return True
    L.append(now); return False

@app.post('/api/auth/login')
def login():
    d = request.get_json(silent=True) or {}
    if throttled(request.remote_addr): return err('Too many attempts. Try again in a few minutes.', 429)
    ident = (d.get('id') or '').strip(); digits = re.sub(r'\D', '', ident)
    r = q1('SELECT * FROM members WHERE email=?', ident) or (q1("SELECT * FROM members WHERE REPLACE(REPLACE(phone,' ',''),'+','')=?", digits) if len(digits) >= 10 else None)
    if not r or not check_password_hash(r['pw_hash'], d.get('pw') or ''): return err('Wrong email/mobile or password', 401)
    run('UPDATE members SET last_active=? WHERE id=?', ms(), r['id'])
    return jsonify({'token': make_token(r['id'])})

def clean_member_fields(d, creating=True):
    e = {}
    g_ = lambda k: (d.get(k) or '').strip()
    if len(g_('name')) < 2: e['name'] = 'Enter the full name'
    if not re.match(r'^\S+@\S+\.\S+$', g_('email')): e['email'] = 'Enter a valid email'
    elif q1('SELECT 1 FROM members WHERE email=?', g_('email')): e['email'] = 'This email is already registered'
    if len(re.sub(r'\D', '', g_('phone'))) < 10: e['phone'] = 'Enter a valid phone number'
    if len(d.get('pw') or '') < 6: e['pw'] = 'Password must be at least 6 characters'
    if not g_('biz'): e['biz'] = 'Enter the business name'
    if g_('ind') not in IND: e['ind'] = 'Choose a work category'
    if not g_('loc'): e['loc'] = 'Enter the city'
    return e

def insert_member(d):
    services = [x.strip() for x in (d.get('services') or '').split(',') if x.strip()] if isinstance(d.get('services'), str) else (d.get('services') or [])
    cur = run("""INSERT INTO members(name,biz,desig,ind,loc,desc,services,img,email,phone,status,role,since,pw_hash,last_active)
                 VALUES(?,?,?,?,?,?,?,?,?,?, 'pending','Member',?,?,?)""",
              d['name'].strip(), d['biz'].strip(), (d.get('desig') or 'Founder').strip(), d['ind'], d['loc'].strip(), (d.get('desc') or '').strip(),
              json.dumps(services), d.get('img') or '', d['email'].strip(), d['phone'].strip(), str(datetime.now().year),
              generate_password_hash(d['pw']), ms())
    return cur.lastrowid

def attach_payment(mid, txn, ptype, method=None, ref=None):
    p = q1('SELECT * FROM payments WHERE txn=?', txn)
    run("UPDATE members SET plan_amt=?, plan_txn=?, plan_method=?, plan_ref=?, pay_status='paid', paid_on=? WHERE id=?",
        FEE, txn, method or p['method'], ref or p['ref'] or '', ms(), mid)
    run("UPDATE payments SET member_id=?, type=? WHERE txn=?", mid, ptype, txn)

@app.post('/api/auth/register')
def register():
    d = request.get_json(silent=True) or {}
    e = clean_member_fields(d)
    if e: return jsonify({'error': 'Please correct the form', 'fields': e}), 400
    p = q1("SELECT * FROM payments WHERE txn=? AND status='paid' AND member_id IS NULL AND amt=?", d.get('txn') or '', FEE)
    if not p: return err('Payment not found or already used. Please pay again.', 402)
    mid = insert_member(d); attach_payment(mid, p['txn'], 'Membership')
    notify_admins(get_db(), 'approval', 'New registration', f"{d['name'].strip()} paid and is waiting for approval.")
    return jsonify({'token': make_token(mid), 'id': mid})

# ---------------------------------------------------------------- payments
def new_txn(): return 'BBC' + uuid.uuid4().hex[:10].upper()

@app.post('/api/payments/order')
def pay_order():
    """Demo payment: creates an order; /api/payments/confirm marks it paid. Swap in a real gateway here later."""
    d = request.get_json(silent=True) or {}
    if d.get('purpose') == 'renew':
        u = current()
        if not u or u['role'] == 'BBC Skin Admin': return err('Please log in again', 401)
    elif throttled('order' + str(request.remote_addr), 30, 600): return err('Too many requests', 429)
    txn = new_txn()
    run("INSERT INTO payments(txn,order_id,type,amt,status,method) VALUES(?,?,?,?, 'created', 'Demo payment')", txn, 'demo_' + txn, d.get('purpose') or 'register', FEE)
    return jsonify({'txn': txn, 'order_id': 'demo_' + txn, 'amount': FEE})

@app.post('/api/payments/confirm')
def pay_confirm():
    oid = (request.get_json(silent=True) or {}).get('order_id') or ''
    p = q1("SELECT * FROM payments WHERE order_id=? AND status='created'", oid)
    if not p: return err('Unknown or already confirmed order', 404)
    run("UPDATE payments SET status='paid', gw_payment_id=?, paid_on=? WHERE order_id=?", 'demo_' + uuid.uuid4().hex[:8], ms(), oid)
    return jsonify({'ok': True, 'txn': p['txn']})

@app.post('/api/me/renew')
@auth(active=False)
def renew():
    if g.admin: return err('Admins do not have a plan')
    p = q1("SELECT * FROM payments WHERE txn=? AND status='paid' AND member_id IS NULL AND amt=?", (request.get_json(silent=True) or {}).get('txn') or '', FEE)
    if not p: return err('Payment not found or already used', 402)
    attach_payment(g.user['id'], p['txn'], 'Renewal'); run('UPDATE members SET renew_pending=1 WHERE id=?', g.user['id'])
    notify_admins(get_db(), 'approval', 'Renewal payment', f"{g.user['name']} paid for renewal.")
    return jsonify({'ok': True})

# ---------------------------------------------------------------- uploads
@app.post('/api/upload')
def upload():
    f = request.files.get('file')
    if not f: return err('No file')
    ext = (f.filename.rsplit('.', 1)[-1] if '.' in f.filename else 'jpg').lower()
    if ext not in ('jpg', 'jpeg', 'png', 'webp') or not (f.mimetype or '').startswith('image/'): return err('Only JPG, PNG or WEBP images')
    if not current() and throttled('up' + str(request.remote_addr), 10, 600): return err('Too many uploads', 429)
    name = uuid.uuid4().hex + '.' + ext; f.save(os.path.join(UPLOADS, name))
    return jsonify({'url': f'{request.url_root}uploads/{name}'})

@app.get('/uploads/<path:name>')
def uploaded(name): return send_from_directory(UPLOADS, name)

# ---------------------------------------------------------------- state (what the app renders)
@app.get('/api/state')
@auth(active=False)
def state():
    u, db = g.user, get_db(); maintenance(db)
    u = q1('SELECT * FROM members WHERE id=?', u['id']); uid, ad = u['id'], g.admin
    run('UPDATE members SET last_active=? WHERE id=? AND ?-last_active>60000 AND status="approved" AND role="Member"', ms(), uid, ms())
    if u['status'] != 'approved' and not ad:   # blocked users only need their own record
        return jsonify({'session': uid, 'members': [member_json(u, True)], 'msgs': [], 'anns': [], 'events': [], 'res': [], 'notifs': [], 'payments': [], 'log': [], 'pref': json.loads(u['pref'])})
    rows = q('SELECT * FROM members') if ad else q("SELECT * FROM members WHERE status='approved' OR role='BBC Skin Admin' OR id=?", uid)
    members = [member_json(r, ad or r['id'] == uid) for r in rows]
    msgs = [{'id': r['id'], 'by': r['by'], 'ts': r['ts'], 'ty': r['ty'], 'tx': r['tx'], 'img': r['img'], 'rp': r['rp'], 're': json.loads(r['re']), 'rep': bool(r['rep']) if ad else False}
            for r in q('SELECT * FROM msgs ORDER BY ts DESC LIMIT 300')][::-1]
    pub = '' if ad else "WHERE status='published'"
    anns = [dict(r) for r in q(f'SELECT * FROM anns {pub} ORDER BY id DESC')]
    events = [{**dict(r), 'regs': json.loads(r['regs'])} for r in q(f'SELECT * FROM events {pub} ORDER BY date')]
    res_ = [dict(r) for r in q(f'SELECT * FROM res {pub} ORDER BY id DESC')]
    notifs = [{'id': r['id'], 'ty': r['ty'], 't': r['t'], 'x': r['x'], 'ts': r['ts'], 'read': bool(r['read'])} for r in q('SELECT * FROM notifs WHERE for_id=? ORDER BY ts DESC LIMIT 100', uid)]
    prs = q('SELECT * FROM payments WHERE member_id IS NOT NULL ORDER BY paid_on DESC') if ad else q('SELECT * FROM payments WHERE member_id=? ORDER BY paid_on DESC', uid)
    pays = [{'id': 'PAY' + r['txn'], 'memberId': r['member_id'], 'type': r['type'], 'txn': r['txn'], 'method': r['method'], 'amt': r['amt'], 'paidOn': r['paid_on'] or 0,
             'status': 'verified' if r['status'] == 'verified' else 'paid'} for r in prs]
    logs = [{'ts': r['ts'], 't': r['t']} for r in q('SELECT * FROM log ORDER BY id DESC LIMIT 30')] if ad else []
    return jsonify({'session': uid, 'members': members, 'msgs': msgs, 'anns': anns, 'events': events, 'res': res_, 'notifs': notifs, 'payments': pays, 'log': logs, 'pref': json.loads(u['pref'])})

# ---------------------------------------------------------------- chat
@app.post('/api/messages')
@auth()
def msg_new():
    d = request.get_json(silent=True) or {}; tx = (d.get('tx') or '').strip()[:2000]
    if not tx and not d.get('img'): return err('Empty message')
    ty = d.get('ty') if d.get('ty') in ('Message', 'Opportunity', 'Activity') else 'Message'
    run('INSERT INTO msgs(by,ts,ty,tx,img,rp) VALUES(?,?,?,?,?,?)', g.user['id'], ms(), ty, tx, d.get('img') or '', int(d.get('rp') or 0))
    return jsonify({'ok': True})

@app.post('/api/messages/<int:mid>/react')
@auth()
def msg_react(mid):
    m = q1('SELECT * FROM msgs WHERE id=?', mid); e = (request.get_json(silent=True) or {}).get('e')
    if not m or e not in ['👍', '❤️', '😂', '🙏', '🎉']: return err('Invalid')
    re_ = json.loads(m['re']); uid = g.user['id']; had = uid in re_.get(e, [])
    for k in list(re_): re_[k] = [u for u in re_[k] if u != uid]
    if not had: re_[e] = re_.get(e, []) + [uid]
    run('UPDATE msgs SET re=? WHERE id=?', json.dumps({k: v for k, v in re_.items() if v}), mid)
    return jsonify({'ok': True})

@app.delete('/api/messages/<int:mid>')
@auth()
def msg_del(mid):
    m = q1('SELECT * FROM msgs WHERE id=?', mid)
    if not m: return err('Not found', 404)
    if m['by'] != g.user['id'] and not g.admin: return err('You can delete only your own messages', 403)
    run('DELETE FROM msgs WHERE id=?', mid); return jsonify({'ok': True})

@app.post('/api/messages/<int:mid>/report')
@auth()
def msg_report(mid):
    run('UPDATE msgs SET rep=1 WHERE id=?', mid); return jsonify({'ok': True})

@app.post('/api/messages/<int:mid>/dismiss')
@auth(admin=True)
def msg_dismiss(mid):
    run('UPDATE msgs SET rep=0 WHERE id=?', mid); return jsonify({'ok': True})

# ---------------------------------------------------------------- member self-service
PROFILE_FIELDS = {'biz', 'name', 'desig', 'ind', 'loc', 'desc', 'offer', 'need', 'img', 'visible', 'sleep'}

@app.put('/api/me')
@auth()
def me_update():
    d = request.get_json(silent=True) or {}; sets, vals = [], []
    for k, v in d.items():
        if k in PROFILE_FIELDS:
            if k == 'ind' and v not in IND: return err('Invalid category')
            sets.append(f'{k if k != "desc" else "desc"}=?'); vals.append(int(bool(v)) if k in ('visible', 'sleep') else str(v or '').strip()[:1500])
        elif k == 'services':
            sets.append('services=?'); vals.append(json.dumps([str(x).strip() for x in v][:20]))
    if sets: run(f'UPDATE members SET {",".join(sets)} WHERE id=?', *vals, g.user['id'])
    return jsonify({'ok': True})

@app.post('/api/me/cat')
@auth()
def cat_save():
    it = request.get_json(silent=True) or {}; cat = json.loads(g.user['cat'])
    item = {'id': it.get('id') or ms(), 'n': (it.get('n') or '').strip()[:120], 'c': (it.get('c') or '').strip()[:60], 'p': (it.get('p') or '').strip()[:30], 'd': (it.get('d') or '').strip()[:600]}
    if not item['n']: return err('Item name required')
    cat = [item if c['id'] == item['id'] else c for c in cat] if any(c['id'] == item['id'] for c in cat) else cat + [item]
    run('UPDATE members SET cat=? WHERE id=?', json.dumps(cat), g.user['id']); return jsonify({'ok': True})

@app.delete('/api/me/cat/<int:cid>')
@auth()
def cat_del(cid):
    cat = [c for c in json.loads(g.user['cat']) if c['id'] != cid]
    run('UPDATE members SET cat=? WHERE id=?', json.dumps(cat), g.user['id']); return jsonify({'ok': True})

@app.put('/api/me/pref')
@auth()
def pref_set():
    d = request.get_json(silent=True) or {}; p = json.loads(g.user['pref'])
    if d.get('k') in ('ann', 'events', 'msgs'): p[d['k']] = bool(d.get('v'))
    run('UPDATE members SET pref=? WHERE id=?', json.dumps(p), g.user['id']); return jsonify({'ok': True})

@app.post('/api/events/<int:eid>/register')
@auth()
def ev_reg(eid):
    e = q1("SELECT * FROM events WHERE id=? AND status='published'", eid)
    if not e: return err('Event not found', 404)
    regs = json.loads(e['regs']); uid = g.user['id']
    regs = [r for r in regs if r != uid] if uid in regs else regs + [uid]
    run('UPDATE events SET regs=? WHERE id=?', json.dumps(regs), eid); return jsonify({'ok': True})

@app.post('/api/notifs/<int:nid>/read')
@auth(active=False)
def notif_read(nid):
    run('UPDATE notifs SET read=1 WHERE id=? AND for_id=?', nid, g.user['id']); return jsonify({'ok': True})

@app.post('/api/notifs/read-all')
@auth(active=False)
def notif_all():
    run('UPDATE notifs SET read=1 WHERE for_id=?', g.user['id']); return jsonify({'ok': True})

# ---------------------------------------------------------------- admin
@app.post('/api/admin/members')
@auth(admin=True)
def admin_create():
    d = request.get_json(silent=True) or {}; e = clean_member_fields(d)
    if e: return jsonify({'error': 'Please correct the form', 'fields': e}), 400
    ref = (d.get('ref') or '').strip()
    if len(ref) < 4: return err('Enter the receipt / reference number')
    mid = insert_member(d); txn = new_txn()
    run("INSERT INTO payments(txn,order_id,member_id,type,amt,status,method,ref,paid_on) VALUES(?,?,?,?,?, 'paid', 'Cash / bank transfer', ?, ?)", txn, 'manual_' + txn, mid, 'Membership', FEE, ref, ms())
    attach_payment(mid, txn, 'Membership', 'Cash / bank transfer', ref)
    log_it(get_db(), f"Created member {d['name'].strip()}"); return jsonify({'id': mid})

@app.post('/api/admin/members/<int:mid>/decide')
@auth(admin=True)
def admin_decide(mid):
    d, st = get_db(), (request.get_json(silent=True) or {}).get('status'); m = q1('SELECT * FROM members WHERE id=?', mid)
    if not m or m['role'] != 'Member' or m['status'] != 'pending': return err('Nothing to decide')
    if st == 'approved':
        d.execute("UPDATE members SET status='approved', last_active=? WHERE id=?", (ms(), mid)); start_plan(d, mid, False)
        d.execute("UPDATE payments SET status='verified' WHERE member_id=? AND status='paid'", (mid,))
        notify(d, 'approval', 'Welcome to BBC', 'Your registration was approved. Your plan is valid for 365 days.', mid)
    elif st == 'rejected':
        d.execute("UPDATE members SET status='rejected' WHERE id=?", (mid,)); notify(d, 'approval', 'Registration not approved', 'Please contact the BBC Skin team.', mid)
    else: return err('Invalid status')
    log_it(d, f"{'Approved' if st == 'approved' else 'Rejected'} {m['name']}"); return jsonify({'ok': True})

@app.post('/api/admin/members/<int:mid>/renewal')
@auth(admin=True)
def admin_renewal(mid):
    d, ok = get_db(), bool((request.get_json(silent=True) or {}).get('ok')); m = q1('SELECT * FROM members WHERE id=?', mid)
    if not m or not m['renew_pending']: return err('No renewal pending')
    if ok:
        d.execute("UPDATE members SET status=CASE WHEN status='expired' THEN 'approved' ELSE status END WHERE id=?", (mid,))
        start_plan(d, mid, True); d.execute("UPDATE payments SET status='verified' WHERE member_id=? AND status='paid'", (mid,))
        notify(d, 'plan', 'Renewal approved', 'Your membership now runs until the new expiry date.', mid)
    else:
        d.execute('UPDATE members SET renew_pending=0 WHERE id=?', (mid,)); notify(d, 'plan', 'Renewal not approved', 'Please contact the BBC Skin team.', mid)
    log_it(d, f"{'Approved' if ok else 'Declined'} renewal of {m['name']}"); return jsonify({'ok': True})

@app.post('/api/admin/members/<int:mid>/status')
@auth(admin=True)
def admin_status(mid):
    st = (request.get_json(silent=True) or {}).get('status'); m = q1("SELECT * FROM members WHERE id=? AND role='Member'", mid)
    if not m or st not in ('suspended', 'approved'): return err('Invalid')
    run('UPDATE members SET status=? WHERE id=?', st, mid)
    notify(get_db(), 'approval', 'Account paused' if st == 'suspended' else 'Access restored', 'Please contact BBC Skin.' if st == 'suspended' else 'You can use BBC again.', mid)
    log_it(get_db(), f"{'Paused' if st == 'suspended' else 'Restored'} {m['name']}"); return jsonify({'ok': True})

@app.post('/api/admin/members/<int:mid>/deact')
@auth(admin=True)
def admin_deact(mid):
    v = int(bool((request.get_json(silent=True) or {}).get('v')))
    run('UPDATE members SET deact=?, last_active=CASE WHEN ?=0 THEN ? ELSE last_active END WHERE id=? AND role="Member"', v, v, ms(), mid)
    log_it(get_db(), f"{'Deactivated' if v else 'Reactivated'} member #{mid}"); return jsonify({'ok': True})

TABLES = {'anns': ('anns', ['t', 'b', 'status']), 'events': ('events', ['t', 'date', 'time', 'loc', 'mode', 'link', 'desc', 'poster', 'status']), 'res': ('res', ['t', 'ty', 'cat', 'd', 'link', 'status'])}

@app.post('/api/admin/<kind>')
@auth(admin=True)
def content_upsert(kind):
    if kind not in TABLES: abort(404)
    tbl, cols = TABLES[kind]; d = request.get_json(silent=True) or {}; db = get_db()
    if not (d.get('t') or '').strip(): return err('Title required')
    if kind == 'events' and (not re.match(r'^\d{4}-\d{2}-\d{2}$', d.get('date') or '') or not re.match(r'^\d{2}:\d{2}$', d.get('time') or '')): return err('Invalid date or time')
    vals = {c: str(d.get(c) or '')[:2000] for c in cols if c in d}
    if d.get('id'):
        if vals: db.execute(f'UPDATE {tbl} SET {",".join(c + "=?" for c in vals)} WHERE id=?', (*vals.values(), d['id']))
    else:
        vals.setdefault('status', 'published')
        if kind == 'anns': vals['d'] = datetime.now().strftime('%Y-%m-%d')
        db.execute(f'INSERT INTO {tbl}({",".join(vals)}) VALUES({",".join("?" * len(vals))})', tuple(vals.values()))
        if vals['status'] == 'published':
            notify_all_members(db, 'event' if kind == 'events' else 'ann', {'events': 'New event', 'anns': 'New announcement', 'res': 'New resource'}[kind], vals['t'])
    log_it(db, 'Saved ' + (d.get('t') or '')); return jsonify({'ok': True})

@app.post('/api/admin/<kind>/<int:iid>/toggle')
@auth(admin=True)
def content_toggle(kind, iid):
    if kind not in TABLES: abort(404)
    tbl = TABLES[kind][0]; r = q1(f'SELECT status FROM {tbl} WHERE id=?', iid)
    if not r: abort(404)
    nxt = 'published' if r['status'] != 'published' else {'anns': 'draft', 'events': 'unpublished', 'res': 'archived'}[kind]
    run(f'UPDATE {tbl} SET status=? WHERE id=?', nxt, iid); return jsonify({'ok': True})

@app.delete('/api/admin/<kind>/<int:iid>')
@auth(admin=True)
def content_delete(kind, iid):
    if kind not in TABLES: abort(404)
    run(f'DELETE FROM {TABLES[kind][0]} WHERE id=?', iid); return jsonify({'ok': True})

@app.get('/api/health')
def health(): return jsonify({'ok': True, 'time': ms()})

# ---------------------------------------------------------------- seed + startup
def seed(db):
    if not db.execute("SELECT 1 FROM members WHERE role='BBC Skin Admin'").fetchone():
        db.execute("""INSERT INTO members(name,biz,desig,ind,loc,desc,email,phone,status,role,visible,since,pw_hash,last_active)
          VALUES('BBC Skin Team','Beyond Business Community','BBC Skin Administrator','Consulting','Puducherry','Official BBC Skin administration.',?, '', 'approved','BBC Skin Admin',0,'2022',?,?)""",
                   (env('ADMIN_EMAIL', 'admin@bbc.demo'), generate_password_hash(env('ADMIN_PASSWORD', 'admin123')), ms()))
    if env('SEED_DEMO', '1') != '1' or db.execute("SELECT 1 FROM members WHERE role='Member'").fetchone(): return
    now = ms(); P = lambda g_, n: f'https://randomuser.me/api/portraits/{g_}/{n}.jpg'
    demo = [('Kumaravel', 'men', 32, 'Green Basket Organic Foods', 'Organic Food & Agriculture', 'Coimbatore', 'member@bbc.demo'), ('Pugazhendi', 'men', 45, 'Thanjai Heritage Catering', 'Food & Catering', 'Thanjavur', None),
            ('Priya', 'women', 44, 'Kovai CleanCare Services', 'Cleaning & Facility Services', 'Coimbatore', None), ('Lakshmi', 'women', 65, 'Madurai Wedding Moments', 'Events & Photography', 'Madurai', None),
            ('Raj', 'men', 52, 'Nellai HomeStyle Interiors', 'Home Interiors & Furnishing', 'Tirunelveli', None), ('Srinivasan', 'men', 61, 'Salem Stitch & Style', 'Tailoring & Apparel', 'Salem', None)]
    for i, (n, gd, pn, biz, ind, loc, em) in enumerate(demo, 1):
        end = now + (120 + i * 20) * DAY
        db.execute("""INSERT INTO members(name,biz,desig,ind,loc,desc,img,email,phone,status,since,pw_hash,last_active,plan_amt,plan_start,plan_end,plan_txn,plan_method,pay_status,paid_on)
          VALUES(?,?,'Founder',?,?,?,?,?,?, 'approved','2023',?,?,?,?,?,?, 'Demo gateway','verified',?)""",
                   (n, biz, ind, loc, f'{biz} — a member of the BBC community.', P(gd, pn), em or f'{n.lower()}@bbc.demo', f'+91 90000 0{1000 + i}', generate_password_hash('demo123'), now - i * 2 * DAY, FEE, end - DAYS * DAY, end, f'SEED{i}', end - DAYS * DAY))
        db.execute("INSERT INTO payments(member_id,type,txn,order_id,method,amt,paid_on,status) VALUES(?,?,?,?,?,?,?,'verified')", (i + 1, 'Membership', f'SEED{i}', f'seed_{i}', 'Demo gateway', FEE, end - DAYS * DAY))
    db.execute("INSERT INTO anns(t,b,d,status) VALUES('Business Growth Workshop','A practical session on growing your business online. Register from the Events tab.',date('now','-2 day'),'published')")
    db.execute("INSERT INTO anns(t,b,d,status) VALUES('Community guidelines','Please be respectful and share only useful, relevant information with fellow members.',date('now','-9 day'),'published')")
    for t, off, tm, loc, mode in [('Networking Meet', 7, '10:00', 'City Business Center, Puducherry', 'In person'), ('Digital Marketing Workshop', 14, '14:00', 'Online (link shared after registration)', 'Online'), ('Business Expo 2027', 30, '10:00', 'Convention Center, Chennai', 'In person')]:
        db.execute("INSERT INTO events(t,date,time,loc,mode,link,desc,poster,status,regs) VALUES(?,date('now',?),?,?,?,'','Official BBC Skin event.','','published','[]')", (t, f'+{off} day', tm, loc, mode))
    for t, ty, cat, d_ in [('Digital Marketing Basics', 'Article', 'Marketing', 'Choosing channels, budgeting and measuring results.'), ('GST and Invoicing Checklist', 'Article', 'Finance', 'A simple checklist to stay compliant.')]:
        db.execute("INSERT INTO res(t,ty,cat,d,link,status) VALUES(?,?,?,?,'','published')", (t, ty, cat, d_))
    for i, tx in enumerate(['Welcome everyone! Please introduce yourself and your business here.', 'Hello all, I help growing firms with strategy and funding readiness.'], 1):
        db.execute("INSERT INTO msgs(by,ts,ty,tx) VALUES(?,?, 'Message', ?)", (i + 1, now - (60 - i) * 60000, tx))
    db.commit()

def init():
    c = raw_db(); c.executescript(SCHEMA); seed(c); maintenance(c); c.close()

def start_scheduler():
    from apscheduler.schedulers.background import BackgroundScheduler
    def job():
        c = raw_db(); maintenance(c); c.close()
    s = BackgroundScheduler(daemon=True); s.add_job(job, 'interval', hours=6); s.start()

init()
def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try: s.connect(('8.8.8.8', 80)); return s.getsockname()[0]
    except Exception: return '127.0.0.1'
    finally: s.close()

if __name__ == '__main__':
    port = int(env('PORT', '5000')); url = f'http://{lan_ip()}:{port}'
    envf = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', '.env')
    if os.path.isdir(os.path.dirname(envf)):   # tell the app where this server is
        open(envf, 'w').write(f'EXPO_PUBLIC_API_URL={url}\nEXPO_PUBLIC_SHOW_DEMO=1\n')
    print(f'\n  BBC server running.  Phone address: {url}\n  (written to app/.env automatically)\n')
    start_scheduler()
    app.run(host='0.0.0.0', port=port, debug=False)
