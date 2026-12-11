import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { useApp, toast } from '../store';
import { Btn, Field, Hint, Card, PoweredBy, BBC_LOGO, Tag, Screen, Row } from '../ui';
import RegisterForm from '../RegisterForm';
import Checkout from '../Checkout';
import { FEE, PLAN_NAME, fmtDate, inr } from '../config';
import { SHOW_DEMO } from '../api';

const Logo = ({ size = 96 }) => <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,.85)' }}><Image source={BBC_LOGO} style={{ width: size, height: size }} resizeMode="cover" /></View>;

export function Splash({ navigation }) {
  const app = useApp();
  const Q = ({ icon, color, t, sub, onPress }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderRadius: 16, padding: 12, marginBottom: 10 }}>
      <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={24} color="#fff" /></View>
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.navy }}>{t}</Text><Text style={{ fontSize: 12.5, color: C.mut }}>{sub}</Text></View>
      <Ionicons name="chevron-forward" size={18} color={C.mut} />
    </TouchableOpacity>
  );
  return (
    <ScrollView style={{ backgroundColor: C.navy }} contentContainerStyle={{ flexGrow: 1, padding: 24, alignItems: 'center', justifyContent: 'center' }}>
      <Logo />
      <Text style={{ color: '#fff', fontSize: 40, fontWeight: '800', letterSpacing: 4, marginTop: 14 }}>BBC</Text>
      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 16 }}>Beyond Business Community</Text>
      <Text style={{ color: 'rgba(255,255,255,.8)', fontSize: 12.5, marginTop: 8, marginBottom: 24, textAlign: 'center' }}>Connect | Collaborate | Learn | Grow | Give Back</Text>
      <View style={{ alignSelf: 'stretch' }}>
        {SHOW_DEMO ? <><Q icon="person" color="#1A5AD6" t="Enter as Member" sub="Kumaravel · one tap (demo)" onPress={() => app.quick('member')} />
        <Q icon="shield-checkmark" color="#7A3FD0" t="Enter as BBC Skin Admin" sub="Full admin access (demo)" onPress={() => app.quick('admin')} /></> : null}
        <Row gap={10}>
          <TouchableOpacity style={{ flex: 1, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,.7)', padding: 13, alignItems: 'center' }} onPress={() => navigation.navigate('Login')}><Text style={{ color: '#fff', fontWeight: '700' }}>Log in</Text></TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, borderRadius: 14, backgroundColor: C.acc, padding: 13, alignItems: 'center' }} onPress={() => navigation.navigate('Register')}><Text style={{ color: '#fff', fontWeight: '700' }}>Create account</Text></TouchableOpacity>
        </Row>
      </View>
      <View style={{ marginTop: 28, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={{ color: 'rgba(255,255,255,.7)', fontSize: 10.5, letterSpacing: 1 }}>POWERED BY BALSAM CREATIVE TECHNOLOGY</Text></View>
    </ScrollView>
  );
}

export function Login({ navigation }) {
  const app = useApp();
  const [busy, setBusy] = useState(false); const [id, setId] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false); const [err, setErr] = useState('');
  return (
    <Screen pad={false}>
      <View style={{ backgroundColor: C.navy, alignItems: 'center', paddingVertical: 26 }}>
        <Logo size={70} /><Text style={{ color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 8 }}>Welcome back</Text><Text style={{ color: 'rgba(255,255,255,.8)' }}>Log in to your BBC community</Text>
      </View>
      <View style={{ padding: 16 }}>
        {SHOW_DEMO ? <Row gap={10}>
          <Btn title="Member demo" kind="light" icon="person" onPress={() => app.quick('member')} style={{ flex: 1 }} />
          <Btn title="Admin demo" kind="light" icon="shield-checkmark" onPress={() => app.quick('admin')} style={{ flex: 1 }} />
        </Row> : null}
        <Field label="Email or mobile number" icon="mail" autoCapitalize="none" placeholder="you@example.com" value={id} onChangeText={setId} />
        <Field label="Password" icon="lock-closed" placeholder="Password" secureTextEntry={!show} value={pw} onChangeText={setPw} error={err}
          right={<TouchableOpacity onPress={() => setShow(!show)}><Text style={{ color: C.blue, fontWeight: '600' }}>{show ? 'Hide' : 'Show'}</Text></TouchableOpacity>} />
        <Btn title={busy ? 'Signing in…' : 'Log in'} disabled={busy} onPress={async () => { setBusy(true); setErr(await app.login(id, pw)); setBusy(false); }} />
        <Row style={{ justifyContent: 'center', marginTop: 14 }}>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}><Text style={{ color: C.blue, fontWeight: '600' }}>Create account</Text></TouchableOpacity>
        </Row>
        {SHOW_DEMO ? <Hint style={{ marginTop: 14 }}>Demo logins: member@bbc.demo / demo123 · admin@bbc.demo / admin123</Hint> : null}
        <PoweredBy />
      </View>
    </Screen>
  );
}

export const Register = () => <Screen><RegisterForm /></Screen>;

/* ---------- status screens (shown instead of the app) ---------- */
const Center = ({ children }) => <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ flexGrow: 1, padding: 24, alignItems: 'center', justifyContent: 'center' }}>{children}</ScrollView>;
const Big = ({ kind, children }) => <View style={{ marginBottom: 12 }}><Tag kind={kind}>{children}</Tag></View>;

export function Pending() {
  const app = useApp(); const m = app.me;
  return (
    <Center>
      <Big kind="w">Pending approval</Big>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.navy }}>Registration received</Text>
      <Hint style={{ textAlign: 'center', maxWidth: 300 }}>Your payment was received. A BBC Skin administrator must review your details before you can enter the member area.</Hint>
      <Card style={{ alignSelf: 'stretch', marginTop: 14 }}><Text style={{ fontWeight: '700' }}>What happens next</Text><Hint>1. Admin reviews your registration{'\n'}2. You receive an approval notice{'\n'}3. Log in and use the community</Hint></Card>
      <Btn title="Check my status" style={{ alignSelf: 'stretch' }} onPress={() => toast(app.mb(m.id).status === 'pending' ? 'Still waiting for approval' : 'Status updated')} />
      <Btn title="Back to login" kind="light" style={{ alignSelf: 'stretch' }} onPress={app.logout} />
    </Center>
  );
}
export const Rejected = () => { const app = useApp(); return (<Center><Big kind="e">Not approved</Big><Text style={{ fontSize: 22, fontWeight: '800', color: C.navy }}>Registration not approved</Text><Hint>Please contact the BBC Skin team for details.</Hint><Btn title="Back to login" kind="light" style={{ alignSelf: 'stretch' }} onPress={app.logout} /></Center>); };
export const Suspended = () => { const app = useApp(); return (<Center><Big kind="w">Access paused</Big><Text style={{ fontSize: 22, fontWeight: '800', color: C.navy }}>Account paused</Text><Hint>Please contact the BBC Skin team to restore access.</Hint><Btn title="Back to login" kind="light" style={{ alignSelf: 'stretch' }} onPress={app.logout} /></Center>); };

export function Expired() {
  const app = useApp(); const m = app.me; const p = m.plan || {};
  const [pay, setPay] = useState(false);
  return (
    <Center>
      <Big kind="e">Membership expired</Big>
      <Text style={{ fontSize: 22, fontWeight: '800', color: C.navy }}>Renew to continue</Text>
      <Hint style={{ textAlign: 'center' }}>Your {PLAN_NAME} ended on {p.end ? fmtDate(p.end) : '—'}.</Hint>
      {p.renewPending ? (
        <Card style={{ alignSelf: 'stretch', marginTop: 12 }}><Text style={{ fontWeight: '700', color: C.warn }}>Renewal under verification</Text><Hint>Your payment was received. BBC Skin will activate your plan shortly.</Hint></Card>
      ) : pay ? (
        <View style={{ alignSelf: 'stretch', marginTop: 10 }}><Checkout amount={FEE} purpose="renew" onPaid={async (info) => { try { await app.renew(info); setPay(false); toast('Renewal submitted for verification'); } catch (e) { toast(e.message); } }} /></View>
      ) : <Btn title={'Renew for ' + inr(FEE)} style={{ alignSelf: 'stretch' }} onPress={() => setPay(true)} />}
      <Btn title="Log out" kind="light" style={{ alignSelf: 'stretch' }} onPress={app.logout} />
    </Center>
  );
}
