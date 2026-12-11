import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ToastAndroid, AppState, View, Text, ActivityIndicator, TouchableOpacity, Image } from 'react-native';
import { api, loadToken, setToken, uploadImage } from './api';
import { DAY, LEAST_DAYS, today } from './config';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const toast = (m) => ToastAndroid.show(m, ToastAndroid.SHORT);

const EMPTY = { session: null, members: [], msgs: [], anns: [], events: [], res: [], notifs: [], payments: [], log: [], pref: { ann: true, events: true, msgs: true } };

export function AppProvider({ children }) {
  const [S, setS] = useState(null);
  const [fail, setFail] = useState('');
  const hasSession = useRef(false);

  const refresh = async () => {
    try {
      const s = await api('GET', '/api/state');
      hasSession.current = true; setS(s); setFail('');
    } catch (e) {
      if (e.status === 401) { await setToken(null); hasSession.current = false; setS(EMPTY); setFail(''); }
      else if (!hasSession.current || e.network) { if (!S) setFail(e.message); }
    }
  };
  const boot = async () => { setFail(''); const t = await loadToken(); if (t) await refresh(); else setS(EMPTY); };
  useEffect(() => { boot(); }, []);

  // keep chat / approvals fresh while the app is open
  useEffect(() => {
    const id = setInterval(() => { if (hasSession.current && AppState.currentState === 'active') refresh(); }, 5000);
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active' && hasSession.current) refresh(); });
    return () => { clearInterval(id); sub.remove(); };
  }, []);

  const api2 = useMemo(() => {
    if (!S) return null;
    const act = async (fn) => { try { const r = await fn(); await refresh(); return r; } catch (e) { toast(e.message); return undefined; } };
    const mb = (id) => S.members.find((m) => m.id === id);
    const me = S.session ? mb(S.session) : null;
    const isAdmin = !!me && me.role === 'BBC Skin Admin';
    const people = () => S.members.filter((m) => m.status === 'approved' && m.role !== 'BBC Skin Admin');
    const actOf = (m) => m.status !== 'approved' ? 'na' : m.deact ? 'deact' : m.sleep ? 'sleep' : (Date.now() - (m.lastActive || 0)) > LEAST_DAYS * DAY ? 'least' : 'active';
    const login = async (id, pw) => { try { const r = await api('POST', '/api/auth/login', { id, pw }); await setToken(r.token); await refresh(); return ''; } catch (e) { return e.message; } };
    return {
      S, mb, me, isAdmin, people, actOf, refresh,
      visible: () => people().filter((m) => m.visible && !m.sleep && !m.deact),
      groupMembers: () => [...S.members.filter((m) => m.role === 'BBC Skin Admin'), ...people()],
      upcoming: () => S.events.filter((e) => e.status === 'published' && e.date >= today()).sort((a, b) => a.date.localeCompare(b.date)),
      pubAnns: () => S.anns.filter((a) => a.status === 'published').sort((a, b) => b.d.localeCompare(a.d)),
      dleft: (m) => (m && m.plan && m.plan.end ? Math.ceil((m.plan.end - Date.now()) / DAY) : null),
      unread: () => S.notifs.filter((n) => !n.read).length,
      pendingCount: () => S.members.filter((m) => m.role !== 'BBC Skin Admin' && (m.status === 'pending' || (m.plan && m.plan.renewPending))).length,
      ledgerOf: (id) => S.payments.filter((x) => x.memberId === id).sort((a, b) => b.paidOn - a.paidOn),

      /* auth */
      login,
      quick: (role) => login(role === 'admin' ? 'admin@bbc.demo' : 'member@bbc.demo', role === 'admin' ? 'admin123' : 'demo123'),
      logout: async () => { await setToken(null); hasSession.current = false; setS(EMPTY); },
      emailTaken: () => false, // checked by the server on submit
      register: async (d, pay, byAdmin) => {
        const img = await uploadImage(d.img);
        const body = { ...d, img, services: d.services || '' };
        if (byAdmin) { const r = await api('POST', '/api/admin/members', { ...body, ref: pay.ref }); await refresh(); return r.id; }
        const r = await api('POST', '/api/auth/register', { ...body, txn: pay.txn });
        await setToken(r.token); await refresh(); return r.id;
      },

      /* admin */
      decide: (id, status) => act(() => api('POST', `/api/admin/members/${id}/decide`, { status })),
      decideRenew: (id, ok) => act(() => api('POST', `/api/admin/members/${id}/renewal`, { ok })),
      setMemberStatus: (id, status) => act(() => api('POST', `/api/admin/members/${id}/status`, { status })),
      setDeact: (id, v) => act(() => api('POST', `/api/admin/members/${id}/deact`, { v })),
      upsert: (kind, item) => act(async () => { const it = { ...item }; if (it.poster) it.poster = await uploadImage(it.poster); return api('POST', `/api/admin/${kind}`, it); }),
      setPub: (kind, id) => act(() => api('POST', `/api/admin/${kind}/${id}/toggle`)),
      removeItem: (kind, id) => act(() => api('DELETE', `/api/admin/${kind}/${id}`)),

      /* membership */
      renew: (pay) => api('POST', '/api/me/renew', { txn: pay.txn }).then(refresh),

      /* chat */
      sendMsg: (o) => act(async () => api('POST', '/api/messages', { tx: o.tx, ty: o.ty, rp: o.rp, img: await uploadImage(o.img) })),
      react: (id, e) => act(() => api('POST', `/api/messages/${id}/react`, { e })),
      delMsg: (id) => act(() => api('DELETE', `/api/messages/${id}`)),
      reportMsg: (id) => act(() => api('POST', `/api/messages/${id}/report`)),
      dismissReport: (id) => act(() => api('POST', `/api/messages/${id}/dismiss`)),

      /* member */
      toggleReg: (id) => act(() => api('POST', `/api/events/${id}/register`)),
      saveProfile: (patch) => act(async () => { const p = { ...patch }; if (p.img !== undefined) p.img = await uploadImage(p.img); return api('PUT', '/api/me', p); }),
      saveCat: (item) => act(() => api('POST', '/api/me/cat', item)),
      delCat: (id) => act(() => api('DELETE', `/api/me/cat/${id}`)),
      setPref: (k, v) => act(() => api('PUT', '/api/me/pref', { k, v })),
      readNotif: (id) => act(() => api('POST', `/api/notifs/${id}/read`)),
      readAll: () => act(() => api('POST', '/api/notifs/read-all')),
    };
  }, [S]);

  if (!api2) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0B2B5E', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
        <Text style={{ color: '#fff', fontSize: 38, fontWeight: '800', letterSpacing: 4 }}>BBC</Text>
        {fail ? (<>
          <Text style={{ color: '#fff', textAlign: 'center', marginTop: 18 }}>{fail}</Text>
          <TouchableOpacity onPress={boot} style={{ marginTop: 16, backgroundColor: '#FF4A1C', paddingHorizontal: 26, paddingVertical: 12, borderRadius: 14 }}><Text style={{ color: '#fff', fontWeight: '700' }}>Try again</Text></TouchableOpacity>
        </>) : <ActivityIndicator color="#fff" style={{ marginTop: 20 }} />}
      </View>
    );
  }
  return <Ctx.Provider value={api2}>{children}</Ctx.Provider>;
}
