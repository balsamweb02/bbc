import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';
import { Btn, Field, Select, Hint, Row, Card, Avatar } from './ui';
import Checkout from './Checkout';
import { useApp, toast } from './store';
import { FEE, IND, DAYS, PLAN_FEAT, PLAN_NAME, inr } from './config';

const SAMPLE = { name: 'Ramya Vengadesan', email: 'ramya@bbc.demo', phone: '+91 98765 43210', pw: 'demo123', pw2: 'demo123', biz: 'TechHub Software Solutions', desig: 'Founder', ind: 'Technology', loc: 'Puducherry', desc: 'Custom software and websites for small businesses.', services: 'Web design, Mobile apps, Hosting', terms: true };
const STEPS = ['Account', 'Business', 'About', 'Payment'];

/** 4-step registration. Used by self sign-up and by the admin "Create member" screen. */
export default function RegisterForm({ byAdmin, onDone }) {
  const app = useApp();
  const [step, setStep] = useState(1);
  const [d, setD] = useState({ ind: '' });
  const [err, setErr] = useState({});
  const set = (k, v) => setD((o) => ({ ...o, [k]: v }));
  const g = (k) => d[k] || '';

  const pickPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, allowsEditing: true, aspect: [1, 1] });
    if (!r.canceled) set('img', r.assets[0].uri);
  };

  const validate = () => {
    const e = {};
    if (step === 1) {
      if (g('name').trim().length < 2) e.name = 'Enter your full name';
      if (!/^\S+@\S+\.\S+$/.test(g('email').trim())) e.email = 'Enter a valid email';
      else if (app.emailTaken(g('email'))) e.email = 'This email is already registered';
      if (g('phone').replace(/\D/g, '').length < 10) e.phone = 'Enter a valid phone number';
      if (g('pw').length < 6) e.pw = 'At least 6 characters';
      if (g('pw2') !== g('pw')) e.pw2 = 'Passwords do not match';
    }
    if (step === 2) {
      if (!g('biz').trim()) e.biz = 'Enter your business name';
      if (!g('desig').trim()) e.desig = 'Enter your designation';
      if (!g('ind')) e.ind = 'Select a work category';
      if (!g('loc').trim()) e.loc = 'Enter your city';
    }
    if (step === 3) {
      if (g('desc').trim().length < 10) e.desc = 'Describe your business in a few words';
      if (!g('terms')) e.terms = 'Please accept the terms to continue';
    }
    setErr(e);
    return !Object.keys(e).length;
  };
  const next = () => { if (validate()) setStep(step + 1); };

  return (
    <View>
      <Text style={{ color: C.mut, fontSize: 13 }}>Step {step} of 4 · {STEPS[step - 1]}</Text>
      <View style={{ height: 5, backgroundColor: C.line, borderRadius: 3, marginTop: 6, marginBottom: 6 }}><View style={{ height: 5, width: `${step * 25}%`, backgroundColor: C.navy, borderRadius: 3 }} /></View>

      {step === 1 ? (<View>
        <Row style={{ marginTop: 10 }}>
          <TouchableOpacity onPress={pickPhoto}><Avatar m={{ id: 5, name: g('name') || 'New', img: g('img') }} size={64} /></TouchableOpacity>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '600' }}>Profile photo</Text><Text style={{ color: C.mut, fontSize: 12.5 }}>Optional · tap the circle</Text></View>
        </Row>
        <Field label="Full name" icon="person" placeholder="Your full name" value={g('name')} onChangeText={(v) => set('name', v)} error={err.name} />
        <Field label="Email address" icon="mail" placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" value={g('email')} onChangeText={(v) => set('email', v)} error={err.email} />
        <Field label="Phone number" icon="call" placeholder="+91 98765 43210" keyboardType="phone-pad" value={g('phone')} onChangeText={(v) => set('phone', v)} error={err.phone} />
        <Field label="Password" icon="lock-closed" placeholder="Min 6 characters" secureTextEntry value={g('pw')} onChangeText={(v) => set('pw', v)} error={err.pw} />
        <Field label="Confirm password" icon="lock-closed" placeholder="Repeat password" secureTextEntry value={g('pw2')} onChangeText={(v) => set('pw2', v)} error={err.pw2} />
        
      </View>) : null}

      {step === 2 ? (<View>
        <Field label="Business name" icon="briefcase" placeholder="e.g. Morgan Retail Co." value={g('biz')} onChangeText={(v) => set('biz', v)} error={err.biz} />
        <Field label="Designation" icon="person" placeholder="e.g. Founder" value={g('desig')} onChangeText={(v) => set('desig', v)} error={err.desig} />
        <Select label="Work category" value={g('ind')} options={IND} onChange={(v) => set('ind', v)} error={err.ind} placeholder="Select work category" />
        <Field label="Location" icon="location" placeholder="City" value={g('loc')} onChangeText={(v) => set('loc', v)} error={err.loc} />
      </View>) : null}

      {step === 3 ? (<View>
        <Field label="Business description" multiline placeholder="What does your business do?" value={g('desc')} onChangeText={(v) => set('desc', v)} error={err.desc} />
        <Field label="Services offered" icon="list" placeholder="Comma separated, e.g. Web design, Hosting" value={g('services')} onChangeText={(v) => set('services', v)} />
        <Card style={{ marginTop: 14, backgroundColor: '#F4F8FE' }}>
          <Row><Ionicons name="shield-checkmark" size={20} color={C.navy} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.navy }}>{PLAN_NAME}</Text><Text style={{ fontSize: 12.5, color: C.mut }}>{inr(FEE)} · {DAYS} days · all features</Text></View></Row>
          <View style={{ marginTop: 8 }}>{PLAN_FEAT.slice(0, 5).map((f) => <Text key={f[1]} style={{ fontSize: 13, color: C.ink, marginVertical: 1 }}>✓ {f[1]}</Text>)}</View>
        </Card>
        <TouchableOpacity onPress={() => set('terms', !g('terms'))} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14 }}>
          <Ionicons name={g('terms') ? 'checkbox' : 'square-outline'} size={24} color={C.navy} />
          <Text style={{ flex: 1, color: C.ink }}>I accept the community terms and privacy policy.</Text>
        </TouchableOpacity>
        {err.terms ? <Text style={{ color: C.err, fontSize: 12.5, marginTop: 4 }}>{err.terms}</Text> : null}
      </View>) : null}

      {step === 4 ? (<View style={{ marginTop: 10 }}>
        <Checkout amount={FEE} admin={byAdmin} onPaid={async (pay) => { try { const id = await app.register(d, pay, byAdmin); toast(byAdmin ? 'Member created — waiting in Approvals' : 'Payment received. Submitted for approval'); onDone && onDone(id); } catch (e) { toast(e.message); if (e.fields) { setErr(e.fields); setStep(1); } } }} />
      </View>) : null}

      {step < 4 ? <Btn title={step < 3 ? 'Continue' : 'Continue to payment'} onPress={next} /> : null}
      {step > 1 ? <Btn title="Back" kind="light" onPress={() => setStep(step - 1)} /> : null}
      <Hint style={{ textAlign: 'center', marginTop: 10 }}>Pay your annual fee, then a BBC Skin administrator reviews every registration.</Hint>
    </View>
  );
}
