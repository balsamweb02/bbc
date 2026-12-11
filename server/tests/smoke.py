"""End-to-end smoke test using Flask's test client. Run: python tests/smoke.py"""
import os, sys, tempfile, io, json
os.environ['DB_PATH'] = os.path.join(tempfile.mkdtemp(), 't.db'); 
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import app as A
c = A.app.test_client()
def J(r): return r.get_json()
def H(t): return {'Authorization': 'Bearer ' + t}
ok = lambda n, cond: print(('PASS ' if cond else 'FAIL ') + n) or (cond or sys.exit(1))

adm = J(c.post('/api/auth/login', json={'id': 'admin@bbc.demo', 'pw': 'admin123'}))['token']
mem = J(c.post('/api/auth/login', json={'id': 'member@bbc.demo', 'pw': 'demo123'}))['token']
ok('bad password rejected', c.post('/api/auth/login', json={'id': 'member@bbc.demo', 'pw': 'x'}).status_code == 401)
ok('login by phone', c.post('/api/auth/login', json={'id': '+91 90000 01001', 'pw': 'demo123'}).status_code == 200)

s = J(c.get('/api/state', headers=H(mem)))
others = [m for m in s['members'] if m['id'] != s['session']]
ok('member state hides others email/phone/plan', all('email' not in m and 'plan' not in m for m in others))
ok('member cannot call admin', c.post('/api/admin/anns', json={'t': 'x'}, headers=H(mem)).status_code == 403)
ok('no token = 401', c.get('/api/state').status_code == 401)

# registration without payment fails, with payment passes
form = dict(name='Ramya V', email='ramya@x.com', phone='+91 98765 43210', pw='secret1', biz='TechHub', ind='Technology', loc='Puducherry', desc='Software')
ok('register without payment blocked', c.post('/api/auth/register', json={**form, 'txn': 'nope'}).status_code == 402)
o = J(c.post('/api/payments/order', json={'purpose': 'register'}))
ok('order created', o['amount'] == 3000)
ok('payment confirm', J(c.post('/api/payments/confirm', json={'order_id': o['order_id']}))['ok'])
ok('cannot confirm twice', c.post('/api/payments/confirm', json={'order_id': o['order_id']}).status_code == 404)
ok('bad form rejected', c.post('/api/auth/register', json={**form, 'email': 'bad', 'txn': o['txn']}).status_code == 400)
r = J(c.post('/api/auth/register', json={**form, 'txn': o['txn']}))
ok('registered', 'token' in r); new = r['id']; nt = r['token']
ok('payment single-use', c.post('/api/auth/register', json={**form, 'email': 'r2@x.com', 'txn': o['txn']}).status_code == 402)
ok('pending user cannot chat', c.post('/api/messages', json={'tx': 'hi'}, headers=H(nt)).status_code == 403)
ok('admin got notified', any(n['t'] == 'New registration' for n in J(c.get('/api/state', headers=H(adm)))['notifs']))

# approval
ok('approve', c.post(f'/api/admin/members/{new}/decide', json={'status': 'approved'}, headers=H(adm)).status_code == 200)
m = next(x for x in J(c.get('/api/state', headers=H(nt)))['members'] if x['id'] == new)
ok('plan set to 365 days', m['status'] == 'approved' and round((m['plan']['end'] - m['plan']['start']) / 86400000) == 365)

# chat
ok('post message', c.post('/api/messages', json={'tx': 'Hello BBC', 'ty': 'Opportunity'}, headers=H(nt)).status_code == 200)
mid = J(c.get('/api/state', headers=H(nt)))['msgs'][-1]['id']
ok('react', c.post(f'/api/messages/{mid}/react', json={'e': '👍'}, headers=H(mem)).status_code == 200)
ok("cannot delete someone else's", c.delete(f'/api/messages/{mid}', headers=H(mem)).status_code == 403)
ok('report then admin sees flag', c.post(f'/api/messages/{mid}/report', headers=H(mem)).status_code == 200 and J(c.get('/api/state', headers=H(adm)))['msgs'][-1]['rep'])
ok('member does not see report flag', not J(c.get('/api/state', headers=H(mem)))['msgs'][-1]['rep'])
ok('owner deletes', c.delete(f'/api/messages/{mid}', headers=H(nt)).status_code == 200)

# profile + catalogue + upload
ok('profile update', c.put('/api/me', json={'biz': 'TechHub Software Solutions', 'services': ['Web', 'Apps'], 'role': 'BBC Skin Admin', 'status': 'approved'}, headers=H(nt)).status_code == 200)
ok('role cannot be escalated', next(x for x in J(c.get('/api/state', headers=H(nt)))['members'] if x['id'] == new)['role'] == 'Member')
ok('catalogue add', c.post('/api/me/cat', json={'n': 'Website', 'c': 'Web', 'p': '₹9,000', 'd': 'Business site'}, headers=H(nt)).status_code == 200)
u = c.post('/api/upload', data={'file': (io.BytesIO(b'\x89PNG fake'), 'a.png', 'image/png')}, content_type='multipart/form-data')
ok('upload png', u.status_code == 200 and '/uploads/' in J(u)['url'])
ok('upload exe rejected', c.post('/api/upload', data={'file': (io.BytesIO(b'x'), 'a.exe', 'application/octet-stream')}, content_type='multipart/form-data').status_code == 400)

# content + events
ok('publish event', c.post('/api/admin/events', json={'t': 'Meet', 'date': '2030-01-01', 'time': '10:00', 'loc': 'Online', 'mode': 'Online'}, headers=H(adm)).status_code == 200)
ev = J(c.get('/api/state', headers=H(nt)))['events']; eid = next(e['id'] for e in ev if e['t'] == 'Meet')
ok('event register', c.post(f'/api/events/{eid}/register', headers=H(nt)).status_code == 200)
ok('member got event notification', any(n['t'] == 'New event' for n in J(c.get('/api/state', headers=H(nt)))['notifs']))
ok('draft hidden from members', (c.post('/api/admin/anns', json={'t': 'Secret', 'b': 'x', 'status': 'draft'}, headers=H(adm)) and not any(a['t'] == 'Secret' for a in J(c.get('/api/state', headers=H(mem)))['anns'])))

# expiry + renewal
db = A.raw_db(); db.execute('UPDATE members SET plan_end=? WHERE id=?', (A.ms() - 1000, new)); db.commit(); A.maintenance(db)
st = J(c.get('/api/state', headers=H(nt)))
ok('plan auto-expires', next(x for x in st['members'] if x['id'] == new)['status'] == 'expired')
ok('expired user blocked from chat', c.post('/api/messages', json={'tx': 'x'}, headers=H(nt)).status_code == 403)
o2 = J(c.post('/api/payments/order', json={'purpose': 'renew'}, headers=H(nt))); c.post('/api/payments/confirm', json={'order_id': o2['order_id']})
ok('renew submitted', c.post('/api/me/renew', json={'txn': o2['txn']}, headers=H(nt)).status_code == 200)
ok('renewal approved', c.post(f'/api/admin/members/{new}/renewal', json={'ok': True}, headers=H(adm)).status_code == 200)
m = next(x for x in J(c.get('/api/state', headers=H(nt)))['members'] if x['id'] == new)
ok('active again with ~365 days', m['status'] == 'approved' and (m['plan']['end'] - A.ms()) > 360 * 86400000)

# 10-day reminder fires once
db.execute('UPDATE members SET plan_end=?, remind=0 WHERE id=?', (A.ms() + 5 * 86400000, new)); db.commit(); A.maintenance(db); A.maintenance(db)
n = sum(1 for x in J(c.get('/api/state', headers=H(nt)))['notifs'] if x['t'] == 'Membership expiring soon')
ok('reminder sent exactly once', n == 1)

# admin payment ledger + cash create
ok('admin cash create', c.post('/api/admin/members', json={**form, 'email': 'cash@x.com', 'ref': 'RCPT-1'}, headers=H(adm)).status_code == 200)
ok('ledger visible to admin only', len(J(c.get('/api/state', headers=H(adm)))['payments']) > len(J(c.get('/api/state', headers=H(mem)))['payments']))
print('\nALL BACKEND CHECKS PASSED')
