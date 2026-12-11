import React, { useState } from 'react';
import { View, Text, Alert, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Screen, Card, Row, H3, Hint, Empty, Search, Chips, Avatar, Tag, Btn, Field, Select, Kpi, statusTag } from '../ui';
import { MemberCard } from '../cards';
import RegisterForm from '../RegisterForm';
import { Ionicons } from '@expo/vector-icons';
import { fmtDate, fmtDT, inr, dayLabel } from '../config';

const needsReview = (m) => m.status === 'pending' || (m.plan && m.plan.renewPending);

export function Approvals({ navigation }) {
  const app = useApp(); const [q, setQ] = useState(''); const [af, setAf] = useState('pending');
  const l = app.S.members.filter((m) => m.role !== 'BBC Skin Admin' && (af === 'all' || (af === 'pending' ? needsReview(m) : m.status === af)) && (!q || (m.name + m.biz + m.email).toLowerCase().includes(q.toLowerCase())));
  return (
    <Screen>
      <Search value={q} onChangeText={setQ} placeholder="Search registrations" />
      <Chips value={af} onChange={setAf} items={[['pending', 'Pending'], ['approved', 'Active'], ['expired', 'Expired'], ['rejected', 'Rejected'], ['all', 'All']]} />
      {l.length ? l.map((m) => {
        const renew = m.plan && m.plan.renewPending;
        return (
          <Card key={m.id}>
            <Row onPress={() => navigation.navigate('Profile', { id: m.id })}>
              <Avatar m={m} size={48} />
              <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{m.name}</Text><Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={1}>{m.biz} · {m.ind}</Text><Text style={{ color: C.mut, fontSize: 12.5 }}>{m.loc}</Text></View>
              {needsReview(m) ? <Tag kind="w">{renew ? 'Renewal' : 'New'}</Tag> : statusTag(m.status)}
            </Row>
            {needsReview(m) ? <>
              <Text style={{ fontSize: 12.5, color: C.mut, marginTop: 8 }}>Paid {inr(m.plan.amt)} via {m.plan.method}{m.plan.ref ? ' · ' + m.plan.ref : ''}</Text>
              <Row gap={10} style={{ marginTop: 8 }}>
                <Btn small kind="green" icon="checkmark" title={renew ? 'Approve renewal' : 'Approve'} onPress={() => (renew ? app.decideRenew(m.id, true) : app.decide(m.id, 'approved'))} />
                <Btn small kind="danger" icon="close" title="Reject" onPress={() => (renew ? app.decideRenew(m.id, false) : app.decide(m.id, 'rejected'))} />
              </Row></> : null}
          </Card>);
      }) : <Empty>No registrations in this view.</Empty>}
    </Screen>
  );
}

export function AMembers({ navigation }) {
  const app = useApp(); const [q, setQ] = useState(''); const [act, setAct] = useState('all'); const [st, setSt] = useState('all');
  const all = app.S.members.filter((m) => m.role !== 'BBC Skin Admin');
  const cnt = (k) => all.filter((m) => app.actOf(m) === k).length;
  const l = all.filter((m) => (st === 'all' || m.status === st) && (act === 'all' || app.actOf(m) === act) && (!q || (m.name + m.biz + m.email).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.name.localeCompare(b.name));
  const AL = { active: ['Active', 'ok'], sleep: ['Sleep', 'w'], least: ['Least active', 'o'], deact: ['Deactivated', 'e'] };
  return (
    <Screen>
      <Btn small icon="person-add" title="Create member" onPress={() => navigation.navigate('CreateMember')} style={{ marginBottom: 10 }} />
      <Search value={q} onChangeText={setQ} placeholder="Search name, business or email" />
      <Row gap={8}><Kpi label="Active" value={cnt('active')} color={C.ok} onPress={() => setAct('active')} /><Kpi label="Sleep" value={cnt('sleep')} color={C.amber} onPress={() => setAct('sleep')} /><Kpi label="Least active" value={cnt('least')} color={C.orange} onPress={() => setAct('least')} /><Kpi label="Deactivated" value={cnt('deact')} color={C.err} onPress={() => setAct('deact')} /></Row>
      <View style={{ height: 10 }} />
      <Chips value={act} onChange={setAct} items={[['all', 'All activity'], ['active', 'Active'], ['sleep', 'Sleep'], ['least', 'Least active'], ['deact', 'Deactivated']]} />
      <Chips value={st} onChange={setSt} items={[['all', 'Any status'], ['approved', 'Approved'], ['pending', 'Pending'], ['expired', 'Expired'], ['suspended', 'Paused'], ['rejected', 'Rejected']]} />
      <Hint>{l.length} member{l.length === 1 ? '' : 's'}</Hint>
      {l.length ? l.map((m) => { const a = AL[app.actOf(m)]; return <MemberCard key={m.id} m={m} onPress={() => navigation.navigate('Profile', { id: m.id })} extra={<View>{statusTag(m.status)}{a ? <Tag kind={a[1]}>{a[0]}</Tag> : null}</View>} />; }) : <Empty>No members match.</Empty>}
    </Screen>
  );
}

export function CreateMember({ navigation }) {
  return <Screen><Hint>Same process as self-registration, including payment. The new member then appears in Approvals for verification.</Hint><RegisterForm byAdmin onDone={() => navigation.goBack()} /></Screen>;
}

const KINDS = [['anns', 'Announcements'], ['events', 'Events'], ['res', 'Resources'], ['mod', 'Reports']];
export function Content({ route, navigation }) {
  const app = useApp(); const [k, setK] = useState(route.params?.k || 'anns');
  React.useEffect(() => { if (route.params?.k) setK(route.params.k); }, [route.params?.k]);
  const confirm = (t, fn) => Alert.alert(t, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: fn }]);
  let body;
  if (k === 'mod') {
    const l = app.S.msgs.slice().reverse().sort((a, b) => (b.rep ? 1 : 0) - (a.rep ? 1 : 0));
    body = <View><Hint>One shared community chat. Remove inappropriate content.</Hint>{l.map((x) => { const s = app.mb(x.by); return (
      <Card key={x.id}>{x.rep ? <Tag kind="e">Reported</Tag> : null}<Text style={{ fontWeight: '700' }}>{s ? s.name : 'Member'} <Text style={{ fontWeight: '400', color: C.mut, fontSize: 12 }}>{fmtDT(x.ts)}</Text></Text><Text style={{ marginVertical: 6 }}>{x.tx || '(photo)'}</Text>
        <Row gap={8}><Btn small kind="danger" title="Remove" onPress={() => app.delMsg(x.id)} />{x.rep ? <Btn small kind="light" title="Dismiss report" onPress={() => app.dismissReport(x.id)} /> : null}</Row></Card>); })}</View>;
  } else {
    const L = app.S[k];
    const sub = (it) => (k === 'events' ? dayLabel(it.date) + ' · ' + it.time + ' · ' + it.regs.length + ' registered' : k === 'res' ? it.ty + ' · ' + it.cat : dayLabel(it.d));
    body = <View>
      <Btn kind="accent" icon="add" title={k === 'anns' ? 'New announcement' : k === 'events' ? 'Create official event' : 'Add resource'} onPress={() => navigation.navigate('ContentForm', { kind: k })} style={{ marginTop: 0, marginBottom: 12 }} />
      {L.length ? L.map((it) => (
        <Card key={it.id}><Row><Text style={{ flex: 1, fontWeight: '700' }}>{it.t}</Text>{statusTag(it.status)}</Row><Hint>{sub(it)}</Hint>
          <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 4 }}>
            <Btn small kind="light" title="Edit" onPress={() => navigation.navigate('ContentForm', { kind: k, id: it.id })} />
            <Btn small kind="light" title={it.status === 'published' ? (k === 'events' ? 'Unpublish' : 'Archive') : 'Publish'} onPress={() => app.setPub(k, it.id)} />
            {k === 'events' ? <Btn small kind="light" title="Registrations" onPress={() => navigation.navigate('Event', { id: it.id })} /> : null}
            <Btn small kind="danger" title="Delete" onPress={() => confirm('Delete “' + it.t + '”?', () => app.removeItem(k, it.id))} />
          </Row></Card>)) : <Empty>Nothing here yet.</Empty>}
    </View>;
  }
  return <Screen><Chips items={KINDS} value={k} onChange={setK} />{body}</Screen>;
}

export function ContentForm({ route, navigation }) {
  const app = useApp(); const { kind, id } = route.params;
  const ex = id ? app.S[kind].find((x) => x.id === id) : null;
  const [d, setD] = useState(ex || { t: '', b: '', date: '', time: '', loc: '', mode: 'In person', link: '', desc: '', ty: 'Article', cat: '', status: 'published', poster: '' });
  const [err, setErr] = useState({});
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const poster = async () => { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 }); if (!r.canceled) set('poster', r.assets[0].uri); };
  const save = async () => {
    const e = {};
    if (!d.t.trim()) e.t = 'Title is required';
    if (kind === 'anns' && !(d.b || '').trim()) e.b = 'Write the announcement';
    if (kind === 'events') {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date || '')) e.date = 'Use YYYY-MM-DD';
      if (!/^\d{2}:\d{2}$/.test(d.time || '')) e.time = 'Use HH:MM (24 hour)';
      if (!(d.loc || '').trim()) e.loc = 'Enter a location or “Online”';
      if (d.link && !/^https?:\/\/\S+$/i.test(d.link)) e.link = 'Must start with http:// or https://';
    }
    if (kind === 'res' && !(d.cat || '').trim()) e.cat = 'Enter a category';
    setErr(e); if (Object.keys(e).length) return;
    const pick = { anns: ['id', 't', 'b', 'status'], events: ['id', 't', 'date', 'time', 'loc', 'mode', 'link', 'desc', 'poster', 'status'], res: ['id', 't', 'ty', 'cat', 'd', 'link', 'status'] }[kind];
    const item = {}; pick.forEach((f) => { if (d[f] !== undefined) item[f] = d[f]; });
    if (kind === 'res') item.d = d.d || d.desc || '';
    if (!item.status || item.status === 'unpublished' || item.status === 'draft' || item.status === 'archived') item.status = d.status;
    await app.upsert(kind, item); toast('Saved'); navigation.goBack();
  };
  return (
    <Screen>
      <Card>
        <Field label="Title" value={d.t} onChangeText={(v) => set('t', v)} error={err.t} />
        {kind === 'anns' ? <Field label="Message" multiline value={d.b} onChangeText={(v) => set('b', v)} error={err.b} /> : null}
        {kind === 'events' ? <View>
          <Field label="Date (YYYY-MM-DD)" placeholder="2027-01-15" value={d.date} onChangeText={(v) => set('date', v)} error={err.date} />
          <Field label="Time (24 hour)" placeholder="14:00" value={d.time} onChangeText={(v) => set('time', v)} error={err.time} />
          <Field label="Location or online status" value={d.loc} onChangeText={(v) => set('loc', v)} error={err.loc} />
          <Select label="Mode" value={d.mode} options={['In person', 'Online']} onChange={(v) => set('mode', v)} />
          <Field label="Registration link (optional)" autoCapitalize="none" placeholder="https://" value={d.link} onChangeText={(v) => set('link', v)} error={err.link} />
          <Field label="Description" multiline value={d.desc} onChangeText={(v) => set('desc', v)} />
          {d.poster ? <Image source={{ uri: d.poster }} style={{ height: 120, borderRadius: 10, marginTop: 10 }} /> : null}
          <Btn kind="light" icon="image" title={d.poster ? 'Change poster' : 'Upload poster (optional)'} onPress={poster} />
        </View> : null}
        {kind === 'res' ? <View>
          <Select label="Type" value={d.ty} options={['Article', 'Video', 'Course']} onChange={(v) => set('ty', v)} />
          <Field label="Category" placeholder="e.g. Marketing" value={d.cat} onChangeText={(v) => set('cat', v)} error={err.cat} />
          <Field label="Description" multiline value={d.d || d.desc} onChangeText={(v) => set('d', v)} />
          <Field label="Link (optional)" autoCapitalize="none" placeholder="https://" value={d.link} onChangeText={(v) => set('link', v)} />
        </View> : null}
        <Select label="Status" value={d.status} options={kind === 'events' ? ['published', 'unpublished'] : kind === 'anns' ? ['published', 'draft'] : ['published', 'archived']} onChange={(v) => set('status', v)} />
        <Btn title={id ? 'Save changes' : 'Create'} onPress={save} />
      </Card>
    </Screen>
  );
}

export function Payments({ navigation }) {
  const app = useApp(); const P = app.S.payments.slice().sort((a, b) => b.paidOn - a.paidOn);
  const tot = P.reduce((a, x) => a + x.amt, 0), ver = P.filter((x) => x.status === 'verified').reduce((a, x) => a + x.amt, 0);
  return (
    <Screen>
      <Row gap={8}><Kpi label="Collected" value={inr(tot)} color={C.navy} /><Kpi label="Verified" value={inr(ver)} color={C.ok} /><Kpi label="Awaiting" value={inr(tot - ver)} color={C.orange} /></Row>
      <H3>Ledger</H3>
      {P.length ? P.map((x) => { const m = app.mb(x.memberId); return (
        <Card key={x.id} onPress={() => m && navigation.navigate('Profile', { id: m.id })}><Row>{m ? <Avatar m={m} size={40} /> : null}<View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{m ? m.name : 'Member'} · {inr(x.amt)}</Text><Text style={{ fontSize: 12, color: C.mut }}>{x.type} · {x.method} · {fmtDate(x.paidOn)}</Text><Text style={{ fontSize: 11.5, color: C.mut }}>{x.txn}</Text></View>{statusTag(x.status)}</Row></Card>); }) : <Empty>No payments yet.</Empty>}
    </Screen>
  );
}

export function AdminSettings() {
  const app = useApp(); const S = app.S;
  const rp = [['Community messages', S.msgs.length], ['Reported messages', S.msgs.filter((x) => x.rep).length], ['Event registrations', S.events.reduce((a, e) => a + e.regs.length, 0)], ['Published announcements', S.anns.filter((a) => a.status === 'published').length], ['Published resources', S.res.filter((r) => r.status === 'published').length], ['Members', S.members.filter((m) => m.role !== 'BBC Skin Admin').length]];
  return (
    <Screen>
      <H3>Activity report</H3>
      <Card>{rp.map(([t, n]) => <Row key={t} style={{ paddingVertical: 4 }}><Text style={{ flex: 1 }}>{t}</Text><Text style={{ fontWeight: '700' }}>{n}</Text></Row>)}<Hint>Live figures from the BBC server.</Hint></Card>
      <Btn kind="light" icon="log-out" title="Log out" onPress={app.logout} />
    </Screen>
  );
}
