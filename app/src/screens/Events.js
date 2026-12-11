import React, { useState } from 'react';
import { View, Text, Image, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Screen, Card, Row, H3, Hint, Empty, Search, Chips, Avatar, Tag, Btn } from '../ui';
import { EvCard, AnnCard } from '../cards';
import { today, dayLabel, fmtDT } from '../config';

export function Events({ navigation }) {
  const app = useApp();
  const up = app.upcoming();
  const past = app.S.events.filter((e) => e.status === 'published' && e.date < today()).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <Screen>
      <Hint>Official events published by BBC Skin</Hint>
      {up.length || past.length ? <>
        {up.map((e) => <EvCard key={e.id} e={e} me={app.S.session} onPress={() => navigation.navigate('Event', { id: e.id })} />)}
        {past.length ? <><H3>Past events</H3>{past.map((e) => <EvCard key={e.id} e={e} me={app.S.session} onPress={() => navigation.navigate('Event', { id: e.id })} />)}</> : null}
      </> : <Empty>No events yet.</Empty>}
    </Screen>
  );
}

export function EventDetail({ route, navigation }) {
  const app = useApp(); const e = app.S.events.find((x) => x.id === route.params.id);
  if (!e) return <Screen><Empty>Event not found.</Empty></Screen>;
  const reg = e.regs.includes(app.S.session), past = e.date < today(), ps = e.regs.map(app.mb).filter(Boolean);
  return (
    <Screen>
      {e.poster ? <Image source={{ uri: e.poster }} style={{ height: 170, borderRadius: 16, marginBottom: 10 }} /> : null}
      <View style={{ backgroundColor: C.navy, borderRadius: 20, padding: 16, marginBottom: 12 }}>
        <Text style={{ color: 'rgba(255,255,255,.85)', fontSize: 12 }}>{e.mode} · Official BBC Skin event</Text>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800', marginVertical: 2 }}>{e.t}</Text>
        <Text style={{ color: '#fff' }}>{dayLabel(e.date)} · {e.time}</Text>
      </View>
      <Card><Row gap={8}><Ionicons name="location" size={16} color={C.navy} /><Text style={{ flex: 1 }}>{e.loc}</Text></Row><Text style={{ marginTop: 8 }}>{e.desc}</Text></Card>
      {e.link && /^https?:\/\/\S+$/i.test(e.link) ? <Btn kind="light" icon="open-outline" title="Registration link" onPress={() => Linking.openURL(e.link)} /> : null}
      {!app.isAdmin ? (past ? <Tag>This event has ended</Tag> : <Btn kind={reg ? 'light' : 'solid'} icon={reg ? 'close-circle' : 'checkmark-circle'} title={reg ? 'Cancel my registration' : 'Register for this event'} onPress={() => { app.toggleReg(e.id); toast(reg ? 'Registration cancelled' : 'You are registered'); }} />) : null}
      {ps.length ? <><H3>Going ({ps.length})</H3><Card>{ps.map((m) => <Row key={m.id} style={{ paddingVertical: 6 }} onPress={() => navigation.navigate('Profile', { id: m.id })}><Avatar m={m} size={40} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{m.name}</Text><Text style={{ fontSize: 12.5, color: C.mut }}>{m.biz}</Text></View></Row>)}</Card></> : null}
    </Screen>
  );
}

export function Learning({ navigation }) {
  const app = useApp(); const [q, setQ] = useState(''); const [rc, setRc] = useState('All');
  const pub = app.S.res.filter((r) => r.status === 'published');
  const cats = ['All', ...new Set(pub.map((r) => r.cat))];
  const l = pub.filter((r) => (rc === 'All' || r.cat === rc) && (!q || (r.t + r.d).toLowerCase().includes(q.toLowerCase())));
  const ic = (r) => (r.ty === 'Video' ? 'play-circle' : r.ty === 'Course' ? 'school' : 'document-text');
  return (
    <Screen>
      <Search value={q} onChangeText={setQ} placeholder="Search resources" />
      <Chips items={cats} value={rc} onChange={setRc} />
      {l.length ? l.map((r) => (
        <Card key={r.id} onPress={() => navigation.navigate('Resource', { id: r.id })}>
          <Row><View style={{ width: 46, height: 46, borderRadius: 12, backgroundColor: C.sky, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={ic(r)} size={24} color={C.navy} /></View><View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{r.t}</Text><Text style={{ color: C.mut, fontSize: 13 }}>{r.ty} · {r.cat}</Text></View><Ionicons name="chevron-forward" size={18} color={C.mut} /></Row>
        </Card>)) : <Empty>No resources found.</Empty>}
    </Screen>
  );
}

export function Resource({ route }) {
  const app = useApp(); const r = app.S.res.find((x) => x.id === route.params.id);
  if (!r) return <Screen><Empty>Resource not found.</Empty></Screen>;
  return (
    <Screen>
      <Card><View style={{ flexDirection: 'row', flexWrap: 'wrap' }}><Tag>{r.ty}</Tag><Tag>{r.cat}</Tag><Tag kind="w">Demo content</Tag></View><Text style={{ fontSize: 20, fontWeight: '800', color: C.navy, marginVertical: 6 }}>{r.t}</Text><Text>{r.d}</Text></Card>
      {r.link && /^https?:\/\/\S+$/i.test(r.link) ? <Btn title={r.ty === 'Video' ? 'Open video' : 'Open resource'} icon="open-outline" onPress={() => Linking.openURL(r.link)} /> : <Hint>No link attached yet.</Hint>}
    </Screen>
  );
}

export function Announcements() {
  const app = useApp(); const l = app.pubAnns();
  return <Screen><Hint>Published by BBC Skin only</Hint>{l.length ? l.map((a) => <AnnCard key={a.id} a={a} />) : <Empty>No announcements yet.</Empty>}</Screen>;
}

export function Notifications() {
  const app = useApp();
  const l = app.S.notifs.filter((n) => !n.for || n.for === app.S.session);
  return (
    <Screen>
      <Btn small kind="light" title="Mark all as read" onPress={app.readAll} style={{ marginBottom: 10 }} />
      {l.length ? l.map((n) => (
        <Card key={n.id} onPress={() => app.readNotif(n.id)} style={n.read ? null : { borderLeftWidth: 4, borderLeftColor: C.navy }}>
          <Row><Text style={{ flex: 1, fontWeight: '700' }}>{n.t}</Text>{n.read ? null : <Tag>New</Tag>}</Row>
          <Text style={{ marginTop: 2 }}>{n.x}</Text>
          <Hint>{fmtDT(n.ts)} · {n.ty}</Hint>
        </Card>)) : <Empty>No notifications.</Empty>}
    </Screen>
  );
}
