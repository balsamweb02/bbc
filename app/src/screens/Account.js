import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Screen, Card, Row, H3, Hint, Btn, Toggle, Info, Tag, PoweredBy, Banner, statusTag } from '../ui';
import { ProfileView } from './Directory';
import Checkout from '../Checkout';
import { FEE, DAYS, DAY, PLAN_NAME, PLAN_FEAT, inr, fmtDate } from '../config';

export function Me({ navigation }) {
  const app = useApp(); const m = app.me;
  const Link = ({ icon, t, sub, to }) => <Row onPress={() => navigation.navigate(to)} style={{ paddingVertical: 10 }}><Ionicons name={icon} size={22} color={C.navy} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{t}</Text><Text style={{ color: C.mut, fontSize: 12.5 }}>{sub}</Text></View><Ionicons name="chevron-forward" size={18} color={C.mut} /></Row>;
  const d = app.dleft(m);
  return (
    <Screen>
      <ProfileView m={m} own navigation={navigation} />
      {!app.isAdmin ? <><H3>Account</H3><Card>
        <Link icon="shield-checkmark" t="My membership" sub={m.plan && m.plan.renewPending ? 'Renewal under verification' : d != null && d <= 10 ? 'Expires in ' + d + ' day' + (d === 1 ? '' : 's') : PLAN_NAME} to="Plan" />
        <Link icon="settings" t="Settings & privacy" sub="Notifications, visibility, activity mode" to="Settings" />
      </Card></> : null}
      <Btn kind="light" icon="log-out" title="Log out" onPress={app.logout} />
      <PoweredBy />
    </Screen>
  );
}

export function Settings() {
  const app = useApp(); const m = app.me; const P = app.S.pref;
  return (
    <Screen>
      <H3>Notifications</H3>
      <Card>
        <Toggle label="Official announcements" value={P.ann} onChange={(v) => app.setPref('ann', v)} />
        <Toggle label="Event reminders" value={P.events} onChange={(v) => app.setPref('events', v)} />
        <Toggle label="Community messages" value={P.msgs} onChange={(v) => app.setPref('msgs', v)} />
      </Card>
      <H3>Privacy</H3>
      <Card><Toggle label="Show me in the member directory" value={m.visible} onChange={(v) => app.saveProfile({ visible: v })} /><Hint>Your phone and email are never shown to other members.</Hint></Card>
      <H3>Activity mode</H3>
      <Card>
        <Toggle label="Sleep mode" value={!!m.sleep} onChange={(v) => { app.saveProfile({ sleep: v }); toast(v ? 'Sleep mode on' : 'You are active again'); }} sub="Hide from the directory and show as sleeping while you take a break." />
        <Hint>Members with no activity for 15 days appear as “Least active” to BBC Skin.</Hint>
      </Card>
    </Screen>
  );
}

export function Plan({ navigation }) {
  const app = useApp(); const m = app.me; const p = m.plan || {}; const d = app.dleft(m);
  const [pay, setPay] = useState(false); const L = app.ledgerOf(m.id);
  const used = p.start && p.end ? Math.min(100, Math.max(0, Math.round(((Date.now() - p.start) / (p.end - p.start)) * 100))) : 0;
  const soon = d != null && d <= 10;
  return (
    <Screen>
      <View style={{ backgroundColor: C.navy, borderRadius: 20, padding: 16, marginBottom: 12 }}>
        <Row><Ionicons name="shield-checkmark" size={26} color="#fff" /><View style={{ flex: 1 }}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 17 }}>{PLAN_NAME}</Text><Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 13 }}>{inr(FEE)} · {DAYS} days · single plan</Text></View><Tag kind={p.renewPending ? 'w' : 'ok'}>{p.renewPending ? 'Renewal pending' : 'Active'}</Tag></Row>
        <View style={{ height: 6, backgroundColor: 'rgba(255,255,255,.25)', borderRadius: 3, marginTop: 14 }}><View style={{ height: 6, width: used + '%', backgroundColor: C.acc, borderRadius: 3 }} /></View>
        <Text style={{ color: '#fff', marginTop: 6, fontSize: 13 }}>{d != null ? d + ' day' + (d === 1 ? '' : 's') + ' left' : ''} · valid till {p.end ? fmtDate(p.end) : '—'}</Text>
      </View>
      {soon && !p.renewPending ? <Banner kind={d <= 3 ? 'e' : 'w'} icon="alert-circle" title={'Expires in ' + d + ' day' + (d === 1 ? '' : 's')} sub="Renew now to keep access without a break." /> : null}
      <Card><Info icon="calendar" label="Started" value={p.start ? fmtDate(p.start) : '—'} /><Info icon="calendar" label="Expires" value={p.end ? fmtDate(p.end) : '—'} /><Info icon="card" label="Paid via" value={p.method} /></Card>
      <H3>What’s included</H3>
      <Card>{PLAN_FEAT.map(([i, t, s]) => <Row key={t} style={{ paddingVertical: 6 }}><Ionicons name={i} size={20} color={C.navy} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{t}</Text><Text style={{ fontSize: 12.5, color: C.mut }}>{s}</Text></View></Row>)}</Card>
      {p.renewPending ? <Banner icon="time" title="Renewal under verification" sub="BBC Skin will extend your plan once the payment is verified." /> : pay ? <Checkout amount={FEE} purpose="renew" onPaid={async (info) => { try { await app.renew(info); setPay(false); toast('Renewal submitted for verification'); } catch (e) { toast(e.message); } }} /> : <Btn title={'Renew for ' + inr(FEE)} icon="refresh" kind={soon ? 'accent' : 'solid'} onPress={() => setPay(true)} />}
      {L.length ? <><H3>Payment history</H3><Card>{L.map((x) => <Row key={x.id} style={{ paddingVertical: 6 }}><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{x.type} · {inr(x.amt)}</Text><Text style={{ fontSize: 12, color: C.mut }}>{x.method} · {fmtDate(x.paidOn)}</Text></View>{statusTag(x.status)}</Row>)}</Card></> : null}
    </Screen>
  );
}
