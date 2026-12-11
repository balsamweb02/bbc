import React, { useRef, useState, useMemo } from 'react';
import { View, Text, FlatList, TextInput, TouchableOpacity, Image, Modal, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Avatar, Card, Row, Chips, Empty, Tag, Hint, Btn, Screen, H3, BBC_LOGO } from '../ui';
import { fmtTime, fmtDT, MONTHS } from '../config';

const REACT = ['👍', '❤️', '😂', '🙏', '🎉'];
const EMO = ['😀', '😂', '😍', '🙏', '👍', '👏', '🎉', '🔥', '💼', '🤝', '✅', '📣', '❤️', '😊', '🙌', '💡'];
const online = (app, m) => !!m && (m.id === app.S.session || (m.status === 'approved' && !m.sleep && !m.deact && (m.role === 'BBC Skin Admin' || Date.now() - (m.lastActive || 0) < 15 * 6e4)));
const hue = (id) => `hsl(${(id * 47) % 360},55%,34%)`;

const Mention = ({ t }) => {
  const parts = t.split(/(@[A-Z][a-zA-Z]+(?: [A-Z][a-zA-Z]+)?)/g);
  return <Text style={{ color: C.ink, fontSize: 15 }}>{parts.map((p, i) => (p.startsWith('@') ? <Text key={i} style={{ color: C.blue, fontWeight: '700' }}>{p}</Text> : p))}</Text>;
};

export function Community({ navigation }) {
  const app = useApp(); const ins = useSafeAreaInsets(); const list = useRef(null);
  const [text, setText] = useState(''); const [ty, setTy] = useState('Message'); const [img, setImg] = useState(''); const [rp, setRp] = useState(0);
  const [sel, setSel] = useState(null); const [tray, setTray] = useState(false); const [emo, setEmo] = useState(false); const [q, setQ] = useState(null);
  const msgs = app.S.msgs;
  const a0 = app.pubAnns()[0];
  const gm = app.groupMembers(); const onl = gm.filter((m) => online(app, m)).length;

  const data = useMemo(() => {
    const out = []; let last = ''; const td = new Date().toDateString(); const yd = new Date(Date.now() - 864e5).toDateString();
    msgs.filter((x) => !q || (x.tx || '').toLowerCase().includes(q.toLowerCase())).forEach((x, i, arr) => {
      const d = new Date(x.ts), ds = d.toDateString();
      if (ds !== last) { last = ds; out.push({ k: 'd' + ds, day: ds === td ? 'Today' : ds === yd ? 'Yesterday' : d.getDate() + ' ' + MONTHS[d.getMonth()] }); }
      const pv = out[out.length - 1];
      out.push({ k: 'm' + x.id, x, same: pv && pv.x && pv.x.by === x.by && x.ts - pv.x.ts < 3e5 });
    });
    return out;
  }, [msgs, q]);

  const send = () => {
    if (!text.trim() && !img) return;
    app.sendMsg({ tx: text.trim(), ty, img, rp }); setText(''); setImg(''); setTy('Message'); setRp(0); setTray(false); setEmo(false);
    setTimeout(() => list.current && list.current.scrollToEnd({ animated: true }), 120);
  };
  const photo = async () => { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5 }); if (!r.canceled) { setImg(r.assets[0].uri); setTray(false); } };
  const quoted = rp ? msgs.find((y) => y.id === rp) : null;

  const renderItem = ({ item }) => {
    if (item.day) return <View style={{ alignSelf: 'center', backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 3, marginVertical: 8 }}><Text style={{ fontSize: 12, color: C.mut }}>{item.day}</Text></View>;
    const x = item.x, s = app.mb(x.by), mine = x.by === app.S.session, isA = s && s.role === 'BBC Skin Admin', qt = x.rp && msgs.find((y) => y.id === x.rp);
    const re = Object.entries(x.re || {}).filter(([e, a]) => a.length);
    return (
      <View style={{ flexDirection: mine ? 'row-reverse' : 'row', alignItems: 'flex-end', marginTop: item.same ? 2 : 8, gap: 6 }}>
        {mine ? null : item.same ? <View style={{ width: 30 }} /> : <Avatar m={s || { id: 0, name: 'M' }} size={30} />}
        <TouchableOpacity activeOpacity={0.9} onLongPress={() => setSel(x)} onPress={() => sel && setSel(null)} style={{ maxWidth: '78%', backgroundColor: mine ? C.mine : '#fff', borderRadius: 12, borderTopLeftRadius: !mine && !item.same ? 2 : 12, borderTopRightRadius: mine && !item.same ? 2 : 12, paddingHorizontal: 10, paddingVertical: 6, elevation: 1 }}>
          {!mine && !item.same ? <Text style={{ fontWeight: '700', fontSize: 13, color: hue(x.by) }}>{s ? s.name : 'Member'}{isA ? '  BBC SKIN' : ''}</Text> : null}
          {qt ? <View style={{ borderLeftWidth: 3, borderLeftColor: C.navy, backgroundColor: 'rgba(11,43,94,.07)', padding: 6, borderRadius: 6, marginVertical: 3 }}><Text style={{ fontWeight: '700', fontSize: 12, color: C.navy }}>{(app.mb(qt.by) || {}).name || 'Member'}</Text><Text numberOfLines={2} style={{ fontSize: 12.5, color: C.mut }}>{qt.tx || 'Photo'}</Text></View> : null}
          {x.ty !== 'Message' ? <Text style={{ fontSize: 12, fontWeight: '700', color: '#C7330C' }}>{x.ty === 'Opportunity' ? '💼 Opportunity' : '📣 Activity'}</Text> : null}
          {x.img ? <Image source={{ uri: x.img }} style={{ width: 220, height: 220, borderRadius: 8, marginVertical: 3 }} /> : null}
          {x.tx ? <Mention t={x.tx} /> : null}
          <Text style={{ fontSize: 10.5, color: C.mut, alignSelf: 'flex-end', marginTop: 1 }}>{x.rep ? '🚩 ' : ''}{fmtTime(x.ts)}</Text>
          {re.length ? <View style={{ flexDirection: 'row', gap: 4, marginTop: 2 }}>{re.map(([e, a]) => <View key={e} style={{ backgroundColor: '#fff', borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1, borderWidth: 1, borderColor: C.line }}><Text style={{ fontSize: 12 }}>{e} {a.length}</Text></View>)}</View> : null}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#E5EDF8' }} behavior="padding">
      <View style={{ backgroundColor: C.navy, paddingTop: ins.top + 6, paddingBottom: 8, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TouchableOpacity onPress={() => navigation.navigate(app.isAdmin ? 'AHome' : 'Home')} style={{ padding: 4 }}><Ionicons name="arrow-back" size={22} color="#fff" /></TouchableOpacity>
        <Image source={BBC_LOGO} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff' }} />
        <TouchableOpacity style={{ flex: 1 }} onPress={() => navigation.navigate('GroupInfo')}>
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>BBC Community</Text>
          <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12 }} numberOfLines={1}>{onl} online · {gm.map((m) => m.name.split(' ')[0]).join(', ')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setQ(q === null ? '' : null)} style={{ padding: 6 }}><Ionicons name="search" size={22} color="#fff" /></TouchableOpacity>
      </View>
      {q !== null ? <View style={{ backgroundColor: '#fff', padding: 8 }}><TextInput autoFocus value={q} onChangeText={setQ} placeholder="Search messages" style={{ backgroundColor: '#F1F5FB', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 }} /></View> : null}
      {a0 ? <TouchableOpacity onPress={() => navigation.navigate('Announcements')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1, borderColor: C.line }}><Ionicons name="megaphone" size={16} color={C.acc} /><Text style={{ flex: 1, fontSize: 13 }} numberOfLines={1}><Text style={{ fontWeight: '700' }}>BBC Skin</Text> · {a0.t}</Text><Ionicons name="chevron-forward" size={14} color={C.mut} /></TouchableOpacity> : null}

      <FlatList ref={list} data={data} keyExtractor={(i) => i.k} renderItem={renderItem} contentContainerStyle={{ padding: 10, paddingBottom: 14 }}
        onContentSizeChange={() => q === null && list.current && list.current.scrollToEnd({ animated: false })}
        ListHeaderComponent={<View style={{ backgroundColor: '#FFF4CC', borderRadius: 10, padding: 8, marginBottom: 6 }}><Text style={{ fontSize: 12, color: '#6B5A00', textAlign: 'center' }}>🔒 One shared group for all approved members. Share thoughts, opportunities and activities. No private messages. Only BBC Skin admins publish events and announcements.</Text></View>}
        ListEmptyComponent={<Empty>No messages yet. Say hello!</Empty>} />

      {quoted ? <View style={{ flexDirection: 'row', backgroundColor: '#fff', padding: 8, alignItems: 'center', borderTopWidth: 1, borderColor: C.line }}><View style={{ flex: 1, borderLeftWidth: 3, borderLeftColor: C.navy, paddingLeft: 8 }}><Text style={{ fontWeight: '700', fontSize: 12, color: C.navy }}>{(app.mb(quoted.by) || {}).name}</Text><Text numberOfLines={1} style={{ color: C.mut, fontSize: 13 }}>{quoted.tx || 'Photo'}</Text></View><TouchableOpacity onPress={() => setRp(0)}><Ionicons name="close" size={20} color={C.mut} /></TouchableOpacity></View> : null}
      {img || ty !== 'Message' ? <View style={{ flexDirection: 'row', backgroundColor: '#fff', padding: 8, alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: C.line }}>{img ? <Image source={{ uri: img }} style={{ width: 44, height: 44, borderRadius: 6 }} /> : null}<Text style={{ flex: 1, color: C.mut }}>{ty !== 'Message' ? 'Posting as ' + ty : 'Photo attached'}</Text><TouchableOpacity onPress={() => { setImg(''); setTy('Message'); }}><Ionicons name="close" size={20} color={C.mut} /></TouchableOpacity></View> : null}
      {emo ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', backgroundColor: '#fff', padding: 6 }}>{EMO.map((e) => <TouchableOpacity key={e} style={{ padding: 8 }} onPress={() => setText((t) => t + e)}><Text style={{ fontSize: 24 }}>{e}</Text></TouchableOpacity>)}</View> : null}
      {tray ? <View style={{ flexDirection: 'row', gap: 18, backgroundColor: '#fff', padding: 14, justifyContent: 'space-around' }}>
        {[['image', 'Photo', '#C2275B', photo], ['bulb', 'Opportunity', '#C26A00', () => { setTy('Opportunity'); setTray(false); }], ['calendar', 'Activity', C.pink, () => { setTy('Activity'); setTray(false); }]].map(([i, l, c, f]) => (
          <TouchableOpacity key={l} onPress={f} style={{ alignItems: 'center' }}><View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={i} size={24} color="#fff" /></View><Text style={{ fontSize: 12, marginTop: 4 }}>{l}</Text></TouchableOpacity>))}
      </View> : null}

      <View style={{ flexDirection: 'row', alignItems: 'flex-end', padding: 8, paddingBottom: 8, gap: 8 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', backgroundColor: '#fff', borderRadius: 24, paddingHorizontal: 8 }}>
          <TouchableOpacity onPress={() => { setEmo(!emo); setTray(false); }} style={{ padding: 8 }}><Ionicons name="happy-outline" size={24} color={C.mut} /></TouchableOpacity>
          <TextInput value={text} onChangeText={setText} placeholder="Message the community" multiline style={{ flex: 1, maxHeight: 110, paddingVertical: 10, fontSize: 15, color: C.ink }} />
          <TouchableOpacity onPress={() => { setTray(!tray); setEmo(false); }} style={{ padding: 8 }}><Ionicons name="attach" size={24} color={C.mut} /></TouchableOpacity>
        </View>
        <TouchableOpacity onPress={send} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="send" size={20} color="#fff" /></TouchableOpacity>
      </View>

      <Modal visible={!!sel} transparent animationType="fade" onRequestClose={() => setSel(null)}>
        <TouchableOpacity activeOpacity={1} onPress={() => setSel(null)} style={{ flex: 1, backgroundColor: 'rgba(5,15,35,.5)', justifyContent: 'center', padding: 30 }}>
          {sel ? <View style={{ backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', padding: 12, backgroundColor: '#F4F8FE' }}>{REACT.map((e) => <TouchableOpacity key={e} onPress={() => { app.react(sel.id, e); setSel(null); }}><Text style={{ fontSize: 28 }}>{e}</Text></TouchableOpacity>)}</View>
            {[['arrow-undo', 'Reply', () => { setRp(sel.id); setSel(null); }],
              ...(sel.by !== app.S.session ? [['flag', 'Report to BBC Skin', () => { app.reportMsg(sel.id); toast('Reported to BBC Skin'); setSel(null); }]] : []),
              ...(sel.by === app.S.session || app.isAdmin ? [['trash', 'Delete message', () => { app.delMsg(sel.id); setSel(null); }]] : [])].map(([i, l, f]) => (
              <TouchableOpacity key={l} onPress={f} style={{ flexDirection: 'row', gap: 12, padding: 15, borderTopWidth: 1, borderColor: '#EDF2F9', alignItems: 'center' }}><Ionicons name={i} size={20} color={l === 'Delete message' ? C.err : C.navy} /><Text style={{ fontSize: 15, color: l === 'Delete message' ? C.err : C.ink }}>{l}</Text></TouchableOpacity>))}
          </View> : null}
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

export function GroupInfo({ navigation }) {
  const app = useApp(); const [t, setT] = useState('opps');
  const M = app.S.msgs; const gm = app.groupMembers().slice().sort((a, b) => online(app, b) - online(app, a) || a.name.localeCompare(b.name));
  const media = M.filter((x) => x.img).reverse(), opps = M.filter((x) => x.ty === 'Opportunity').reverse();
  const onl = gm.filter((m) => online(app, m)).length;
  return (
    <Screen>
      <Card style={{ alignItems: 'center' }}>
        <Image source={BBC_LOGO} style={{ width: 80, height: 80, borderRadius: 40 }} />
        <Text style={{ fontSize: 20, fontWeight: '800', color: C.navy, marginTop: 6 }}>BBC Community</Text>
        <Hint>Group · {gm.length} members · {onl} online</Hint>
        <Btn small icon="chatbubbles" title="Open chat" onPress={() => navigation.navigate('Community')} style={{ marginTop: 6 }} />
      </Card>
      <Card><Text style={{ fontWeight: '700' }}>About this group</Text><Text style={{ marginTop: 4 }}>One common space for approved BBC members to share thoughts, opportunities and activities. There are no private chats. Announcements and official events are published only by BBC Skin.</Text></Card>
      <Chips items={[['opps', 'Opportunities'], ['media', 'Media']]} value={t} onChange={setT} />
      {t === 'media' ? (media.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{media.map((x) => <Image key={x.id} source={{ uri: x.img }} style={{ width: '32%', aspectRatio: 1, borderRadius: 6 }} />)}</View> : <Empty>No photos shared yet.</Empty>)
        : opps.length ? opps.map((x) => { const a = app.mb(x.by); return <Card key={x.id}><Row>{a ? <Avatar m={a} size={38} /> : null}<View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{a ? a.name : 'Member'}</Text><Text style={{ fontSize: 12, color: C.mut }}>{a ? a.biz : ''} · {fmtDT(x.ts)}</Text></View><Tag kind="o">💼 Opportunity</Tag></Row><Text style={{ marginTop: 8 }}>{x.tx}</Text></Card>; }) : <Empty>No opportunities posted yet.</Empty>}
      <H3>{gm.length} members</H3>
      <Card>{gm.map((m) => <Row key={m.id} style={{ paddingVertical: 6 }} onPress={() => navigation.navigate('Profile', { id: m.id })}><Avatar m={m} size={40} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>{m.name}</Text><Text style={{ fontSize: 12.5, color: C.mut }}>{m.biz}</Text></View>{online(app, m) ? <Text style={{ color: '#1E9E57', fontSize: 12, fontWeight: '600' }}>online</Text> : null}</Row>)}</Card>
    </Screen>
  );
}
