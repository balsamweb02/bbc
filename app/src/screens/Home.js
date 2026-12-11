import React from 'react';
import { View, Text } from 'react-native';
import { C } from '../theme';
import { useApp } from '../store';
import { Screen, Card, Row, H3, Tile, TileGrid, Kpi, Banner, Avatar, PoweredBy, Empty, Tag, Hint } from '../ui';
import { EvCard, AnnCard } from '../cards';
import { greet } from '../config';

const Welcome = ({ m, sub, tag }) => (
  <View style={{ backgroundColor: C.navy, borderRadius: 20, padding: 16, marginBottom: 12 }}>
    <Row><Avatar m={m} size={52} /><View style={{ flex: 1 }}><Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12 }}>{greet()}</Text><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }} numberOfLines={1}>{m.name.split(' ')[0]} 👋</Text><Text style={{ color: 'rgba(255,255,255,.85)' }} numberOfLines={1}>{sub}</Text></View><Tag>{tag}</Tag></Row>
  </View>
);

export function MemberHome({ navigation }) {
  const app = useApp(); const m = app.me; const d = app.dleft(m);
  const an = app.pubAnns()[0], ev = app.upcoming()[0], up = app.upcoming().length;
  const acts = app.S.msgs.slice(-2).reverse();
  const go = (n, p) => () => navigation.navigate(n, p);
  return (
    <Screen>
      <Welcome m={m} sub={m.biz} tag="Member" />
      {m.plan && m.plan.renewPending ? <Banner icon="time" title="Renewal under verification" sub="BBC Skin is verifying your payment." onPress={go('Plan')} />
        : d != null && d <= 10 ? <Banner kind={d <= 3 ? 'e' : 'w'} icon="alert-circle" title={'Membership expires in ' + d + ' day' + (d === 1 ? '' : 's')} sub="Tap to renew" onPress={go('Plan')} /> : null}
      <Row gap={8}>
        <Kpi label="Members" value={app.people().length} color={C.navy} onPress={go('Members')} />
        <Kpi label="Upcoming events" value={up} color={C.pink} onPress={go('Events')} />
        <Kpi label="New alerts" value={app.unread()} color={C.orange} onPress={go('Notifications')} />
      </Row>
      <H3>Explore</H3>
      <TileGrid>
        <Tile icon="megaphone" color={C.orange} title="Updates" onPress={go('Announcements')} />
        <Tile icon="people" color={C.blue} title="Members" onPress={go('Members')} />
        <Tile icon="calendar" color={C.pink} title="Events" badge={up || ''} onPress={go('Events')} />
        <Tile icon="bulb" color={C.purple} title="Opportunities" onPress={go('Community')} />
        <Tile icon="chatbubbles" color={C.rose} title="Discussions" onPress={go('Community')} />
        <Tile icon="book" color={C.amber} title="Learning" onPress={go('Learning')} />
        <Tile icon="bag-handle" color={C.teal} title="Catalogue" onPress={go('Catalogue')} />
        <Tile icon="notifications" color={C.navy} title="Alerts" badge={app.unread() || ''} onPress={go('Notifications')} />
        <Tile icon="person" color={C.ok} title="Profile" onPress={go('Me')} />
      </TileGrid>
      {an ? <><H3 more="See all" onMore={go('Announcements')}>Latest announcement</H3><AnnCard a={an} /></> : null}
      {ev ? <><H3 more="See all" onMore={go('Events')}>Next event</H3><EvCard e={ev} me={m.id} onPress={() => navigation.navigate('Event', { id: ev.id })} /></> : null}
      <H3 more="Open chat" onMore={go('Community')}>Community activity</H3>
      <Card>{acts.map((x) => { const w = app.mb(x.by); return w ? <Row key={x.id} style={{ marginVertical: 5 }}><Avatar m={w} size={34} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '700', fontSize: 13.5 }}>{w.name}</Text><Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={1}>{x.tx || 'Shared a photo'}</Text></View></Row> : null; })}</Card>
      <Text style={{ textAlign: 'center', color: C.mut, fontSize: 12, marginTop: 14 }}>Connect | Collaborate | Learn | Grow | Give Back</Text>
      <PoweredBy />
    </Screen>
  );
}

export function AdminHome({ navigation }) {
  const app = useApp(); const m = app.me;
  const M = app.S.members.filter((x) => x.role !== 'BBC Skin Admin');
  const pend = M.filter((x) => x.status === 'pending' || (x.plan && x.plan.renewPending));
  const rep = app.S.msgs.filter((x) => x.rep).length;
  const dr = app.S.anns.filter((a) => a.status === 'draft').length + app.S.events.filter((e) => e.status === 'unpublished').length;
  const go = (n, p) => () => navigation.navigate(n, p);
  const Attn = ({ icon, color, t, sub, n, onPress }) => (
    <Card onPress={onPress}><Row><View style={{ width: 38, height: 38, borderRadius: 10, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#fff', fontWeight: '800' }}>{n}</Text></View><View style={{ flex: 1 }}><Text style={{ fontWeight: '700' }}>{t}</Text><Text style={{ color: C.mut, fontSize: 12.5 }}>{sub}</Text></View></Row></Card>
  );
  return (
    <Screen>
      <Welcome m={m} sub="BBC Skin Administrator" tag="Admin" />
      <Row gap={8}>
        <Kpi label="Pending" value={pend.length} color={C.orange} onPress={go('Approvals')} />
        <Kpi label="Members" value={M.filter((x) => x.status === 'approved').length} color={C.navy} onPress={go('AMembers')} />
        <Kpi label="Events" value={app.upcoming().length} color={C.pink} onPress={go('Content', { k: 'events' })} />
      </Row>
      <H3>Quick actions</H3>
      <TileGrid>
        <Tile icon="person-add" color={C.ok} title="Create Member" onPress={go('CreateMember')} />
        <Tile icon="megaphone" color={C.orange} title="Announce" onPress={go('ContentForm', { kind: 'anns' })} />
        <Tile icon="calendar" color={C.purple} title="New event" onPress={go('ContentForm', { kind: 'events' })} />
        <Tile icon="card" color={C.amber} title="Payments" onPress={go('Payments')} />
        <Tile icon="notifications" color={C.rose} title="Alerts" badge={app.unread() || ''} onPress={go('Notifications')} />
        <Tile icon="settings" color={C.navy} title="Settings" onPress={go('AdminSettings')} />
      </TileGrid>
      <H3>Needs attention</H3>
      <Attn t="Registrations & renewals" sub="Waiting for review" n={pend.length} color={C.orange} onPress={go('Approvals')} />
      <Attn t="Reported messages" sub="Community reports" n={rep} color={C.rose} onPress={go('Content', { k: 'mod' })} />
      <Attn t="Draft updates" sub="Unpublished items" n={dr} color={C.amber} onPress={go('Content', { k: 'anns' })} />
      <H3>Recent activity</H3>
      <Card>{app.S.log.length ? app.S.log.slice(0, 6).map((l, i) => <Text key={i} style={{ marginVertical: 3, color: C.ink }}>• {l.t}</Text>) : <Hint>No admin activity yet. Approve a registration or publish an announcement to see it here.</Hint>}</Card>
      <PoweredBy />
    </Screen>
  );
}
