import React, { useState, useMemo } from 'react';
import { View, Text, Image, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Screen, Card, Row, H3, Hint, Empty, Search, Select, Avatar, Tag, Btn, Field, Info, statusTag } from '../ui';
import { MemberCard } from '../cards';
import { IND, fmtDate, inr } from '../config';

export function Directory({ navigation }) {
  const app = useApp();
  const [q, setQ] = useState(''); const [ind, setInd] = useState(''); const [loc, setLoc] = useState('');
  const src = app.visible();
  const locs = [...new Set(src.map((m) => m.loc))].sort();
  const l = src.filter((m) => (!ind || m.ind === ind) && (!loc || m.loc === loc) && (!q || (m.name + m.biz + m.desig + m.desc + m.services.join(' ')).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Screen>
      <Search value={q} onChangeText={setQ} placeholder="Search name, business or service" />
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}><Select value={ind} options={['All categories', ...IND.filter((c) => src.some((m) => m.ind === c))]} onChange={(v) => setInd(v === 'All categories' ? '' : v)} placeholder="All categories" /></View>
        <View style={{ flex: 1 }}><Select value={loc} options={['All locations', ...locs]} onChange={(v) => setLoc(v === 'All locations' ? '' : v)} placeholder="All locations" /></View>
      </Row>
      <Hint style={{ marginTop: 10 }}>{l.length} member{l.length === 1 ? '' : 's'}</Hint>
      {l.length ? l.map((m) => <MemberCard key={m.id} m={m} onPress={() => navigation.navigate('Profile', { id: m.id })} />) : <Empty>No members match your search.</Empty>}
    </Screen>
  );
}

export function Catalogue({ navigation }) {
  const app = useApp(); const [q, setQ] = useState('');
  const l = [];
  app.visible().forEach((m) => m.cat.forEach((c) => { if (!q || (c.n + c.d + c.c + m.biz).toLowerCase().includes(q.toLowerCase())) l.push([m, c]); }));
  return (
    <Screen>
      <Search value={q} onChangeText={setQ} placeholder="Search products and services" />
      {l.length ? l.map(([m, c]) => (
        <Card key={m.id + '-' + c.id} onPress={() => navigation.navigate('Profile', { id: m.id })}>
          <Row><View style={{ width: 54, height: 54, borderRadius: 12, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 24 }}>📦</Text></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{c.n}</Text>{c.p ? <Text style={{ color: C.ok, fontWeight: '700' }}>{c.p}</Text> : null}<Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={2}>{c.d}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{m.biz}</Text></View></Row>
        </Card>)) : <Empty>No catalogue items found.</Empty>}
    </Screen>
  );
}

export function ProfileView({ m, own, admin, navigation }) {
  const app = useApp();
  const act = app.actOf(m);
  const AL = { active: ['Active', 'ok'], sleep: ['Sleep mode', 'w'], least: ['Least active', 'o'], deact: ['Deactivated', 'e'] }[act];
  const posts = app.S.msgs.filter((x) => x.by === m.id && x.ty !== 'Message').slice(-3).reverse();
  const isAd = m.role === 'BBC Skin Admin';
  return (
    <View>
      <Card style={{ alignItems: 'center' }}>
        <Avatar m={m} size={92} />
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.navy, marginTop: 8 }}>{m.name}</Text>
        <Text style={{ color: C.mut }}>{m.desig} · {m.biz}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, justifyContent: 'center' }}>
          <Tag>{m.ind}</Tag><Tag>{m.loc}</Tag>{isAd ? <Tag kind="o">BBC Skin</Tag> : <Tag kind="ok">✓ BBC verified member</Tag>}
        </View>
        {!isAd ? <Hint>Member since {m.since}</Hint> : null}
      </Card>
      {m.desc ? <Card><Text style={{ fontWeight: '700', color: C.navy }}>About</Text><Text style={{ marginTop: 4, color: C.ink }}>{m.desc}</Text></Card> : null}
      {m.services.length ? <Card><Text style={{ fontWeight: '700', color: C.navy }}>Services</Text>{m.services.map((s) => <Text key={s} style={{ marginTop: 4 }}>• {s}</Text>)}</Card> : null}
      {m.offer || m.need ? <Card>{m.offer ? <Info icon="gift" label="What we offer" value={m.offer} /> : null}{m.need ? <Info icon="search" label="What we need" value={m.need} /> : null}</Card> : null}
      {m.cat.length ? <><H3>Catalogue</H3>{m.cat.map((c) => <Card key={c.id}><Row><Text style={{ flex: 1, fontWeight: '700' }}>{c.n}</Text>{c.p ? <Text style={{ color: C.ok, fontWeight: '700' }}>{c.p}</Text> : null}</Row><Tag>{c.c}</Tag><Text style={{ color: C.ink }}>{c.d}</Text></Card>)}</> : null}
      {posts.length ? <><H3>Recent posts</H3>{posts.map((p) => <Card key={p.id}><Tag kind="o">{p.ty}</Tag><Text>{p.tx}</Text></Card>)}</> : null}
      {(own || admin) && !isAd ? <Card><Info icon="mail" label="Email" value={m.email} /><Info icon="call" label="Phone" value={m.phone} /></Card> : <Hint>Phone and email are private. Connect with members in the community chat.</Hint>}
      {own ? <><Btn title="Edit profile" icon="create" onPress={() => navigation.navigate('EditProfile')} /><Btn title="My catalogue" kind="light" icon="bag-handle" onPress={() => navigation.navigate('MyCatalogue')} /></> : null}
      {admin && !isAd ? <AdminPanel m={m} AL={AL} /> : null}
    </View>
  );
}

function AdminPanel({ m, AL }) {
  const app = useApp(); const L = app.ledgerOf(m.id); const d = app.dleft(m);
  const confirm = (t, fn) => Alert.alert(t, undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Yes', onPress: fn }]);
  return (
    <View>
      <H3>Admin controls</H3>
      <Card>
        <Row>{statusTag(m.status)}{AL ? <Tag kind={AL[1]}>{AL[0]}</Tag> : null}</Row>
        <Info icon="time" label="Last active" value={m.lastActive ? fmtDate(m.lastActive) : 'No activity yet'} />
        <Info icon="chatbubble" label="Messages posted" value={String(app.S.msgs.filter((x) => x.by === m.id).length)} />
        {m.plan ? <><Info icon="shield-checkmark" label="Membership" value={m.plan.end ? 'Valid till ' + fmtDate(m.plan.end) + (d != null && d >= 0 ? ' (' + d + ' days left)' : '') : 'Awaiting approval'} /></> : null}
        {m.status === 'pending' ? <Row gap={10}><Btn small kind="green" title="Approve" onPress={() => app.decide(m.id, 'approved')} /><Btn small kind="danger" title="Reject" onPress={() => app.decide(m.id, 'rejected')} /></Row> : null}
        {m.status === 'approved' ? <Btn kind="danger" title="Pause account" onPress={() => confirm('Pause ' + m.name + '?', () => app.setMemberStatus(m.id, 'suspended'))} /> : null}
        {m.status === 'suspended' ? <Btn kind="green" title="Restore access" onPress={() => app.setMemberStatus(m.id, 'approved')} /> : null}
        {m.status === 'approved' ? <Btn kind="light" title={m.deact ? 'Reactivate profile' : 'Deactivate profile (hide from directory)'} onPress={() => app.setDeact(m.id, !m.deact)} /> : null}
      </Card>
      {L.length ? <><H3>Payment history</H3><Card>{L.map((x) => <Row key={x.id} style={{ paddingVertical: 6 }}><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{x.type} · {inr(x.amt)}</Text><Text style={{ fontSize: 12, color: C.mut }}>{x.method} · {fmtDate(x.paidOn)} · {x.txn}</Text></View>{statusTag(x.status)}</Row>)}</Card></> : null}
    </View>
  );
}

export function Profile({ route, navigation }) {
  const app = useApp(); const m = app.mb(route.params.id);
  return <Screen>{m && (m.status === 'approved' || app.isAdmin) ? <ProfileView m={m} own={m.id === app.S.session} admin={app.isAdmin} navigation={navigation} /> : <Empty>Profile not available.</Empty>}</Screen>;
}

export function EditProfile({ navigation }) {
  const app = useApp(); const m = app.me;
  const [d, setD] = useState({ biz: m.biz, name: m.name, desig: m.desig, ind: m.ind, loc: m.loc, desc: m.desc, services: m.services.join(', '), offer: m.offer, need: m.need, img: m.img });
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const pick = async () => { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, allowsEditing: true, aspect: [1, 1] }); if (!r.canceled) set('img', r.assets[0].uri); };
  const save = async () => {
    if (!d.biz.trim() || !d.name.trim()) return toast('Business and owner name are required');
    await app.saveProfile({ ...d, services: d.services.split(',').map((x) => x.trim()).filter(Boolean) }); toast('Profile saved'); navigation.goBack();
  };
  return (
    <Screen>
      <Card><Row><Avatar m={{ ...m, img: d.img }} size={60} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>Profile photo</Text><Text style={{ color: C.mut, fontSize: 12.5 }}>Uploaded to the BBC server</Text></View><Btn small title="Change" icon="camera" onPress={pick} /></Row></Card>
      <Field label="Business name" value={d.biz} onChangeText={(v) => set('biz', v)} />
      <Field label="Owner name" value={d.name} onChangeText={(v) => set('name', v)} />
      <Field label="Designation" value={d.desig} onChangeText={(v) => set('desig', v)} />
      <Select label="Work category" value={d.ind} options={IND} onChange={(v) => set('ind', v)} />
      <Field label="Location" value={d.loc} onChangeText={(v) => set('loc', v)} />
      <Field label="Business description" multiline value={d.desc} onChangeText={(v) => set('desc', v)} />
      <Field label="Services offered (comma separated)" value={d.services} onChangeText={(v) => set('services', v)} />
      <Field label="What we offer" value={d.offer} onChangeText={(v) => set('offer', v)} />
      <Field label="What we need" value={d.need} onChangeText={(v) => set('need', v)} />
      <Btn title="Save changes" onPress={save} />
    </Screen>
  );
}

export function MyCatalogue() {
  const app = useApp(); const m = app.me;
  const blank = { n: '', c: '', p: '', d: '' };
  const [d, setD] = useState(blank);
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const save = () => { if (!d.n.trim() || !d.d.trim()) return toast('Name and description are required'); app.saveCat(d); setD(blank); toast('Item saved'); };
  return (
    <Screen>
      <Hint>Shown on your profile like a WhatsApp Business catalogue. Only you can edit it.</Hint>
      {m.cat.length ? m.cat.map((c) => (
        <Card key={c.id}><Row><Text style={{ flex: 1, fontWeight: '700' }}>{c.n}</Text>{c.p ? <Text style={{ color: C.ok, fontWeight: '700' }}>{c.p}</Text> : null}</Row><Tag>{c.c}</Tag><Text>{c.d}</Text>
          <Row gap={8} style={{ marginTop: 8 }}><Btn small kind="light" title="Edit" onPress={() => setD(c)} /><Btn small kind="danger" title="Delete" onPress={() => app.delCat(c.id)} /></Row></Card>)) : <Empty>No items yet.</Empty>}
      <H3>{d.id ? 'Edit item' : 'Add item'}</H3>
      <Card>
        <Field label="Item name" placeholder="e.g. Brand workshop" value={d.n} onChangeText={(v) => set('n', v)} />
        <Field label="Category" placeholder="e.g. Consulting" value={d.c} onChangeText={(v) => set('c', v)} />
        <Field label="Price (optional)" placeholder="e.g. ₹12,000" value={d.p} onChangeText={(v) => set('p', v)} />
        <Field label="Description" multiline value={d.d} onChangeText={(v) => set('d', v)} />
        <Btn title={d.id ? 'Update item' : 'Add item'} onPress={save} />
        {d.id ? <Btn title="Cancel" kind="light" onPress={() => setD(blank)} /> : null}
      </Card>
    </Screen>
  );
}
