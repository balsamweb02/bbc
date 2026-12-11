import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, Modal, FlatList, Switch, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, shadow } from './theme';

export const BBC_LOGO = require('../assets/bbc.png');
export const BAL_LOGO = require('../assets/bal_lt.png');

export const Screen = ({ children, style, pad = true, scroll = true }) => {
  const inner = pad ? { padding: 14, paddingBottom: 30 } : null;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior="padding">
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[inner, style]}>{children}</ScrollView> : <View style={[{ flex: 1 }, inner, style]}>{children}</View>}
    </KeyboardAvoidingView>
  );
};

export const Card = ({ children, style, onPress }) => {
  const P = onPress ? TouchableOpacity : View;
  return <P activeOpacity={0.7} onPress={onPress} style={[s.card, style]}>{children}</P>;
};

export const Row = ({ children, style, onPress, gap = 12 }) => {
  const P = onPress ? TouchableOpacity : View;
  return <P activeOpacity={0.7} onPress={onPress} style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</P>;
};

export const H3 = ({ children, more, onMore, style }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', marginTop: 16, marginBottom: 8, marginHorizontal: 2 }, style]}>
    <Text style={{ fontSize: 15, fontWeight: '700', color: C.navy, flex: 1 }}>{children}</Text>
    {more ? <TouchableOpacity onPress={onMore}><Text style={{ fontSize: 12.5, fontWeight: '600', color: C.blue }}>{more}</Text></TouchableOpacity> : null}
  </View>
);

export const Hint = ({ children, style }) => <Text style={[{ fontSize: 12.5, color: C.mut, marginVertical: 4, marginHorizontal: 2 }, style]}>{children}</Text>;
export const Empty = ({ children }) => <Text style={{ textAlign: 'center', color: C.mut, padding: 28 }}>{children}</Text>;

export const Btn = ({ title, onPress, kind = 'solid', small, disabled, icon, style }) => {
  const bg = { solid: C.navy, light: '#fff', accent: C.acc, green: C.ok, danger: C.errBg }[kind];
  const fg = { solid: '#fff', light: C.navy, accent: '#fff', green: '#fff', danger: C.err }[kind];
  return (
    <TouchableOpacity activeOpacity={0.8} disabled={disabled} onPress={onPress}
      style={[{ backgroundColor: bg, borderRadius: small ? 20 : 14, paddingVertical: small ? 8 : 13, paddingHorizontal: small ? 14 : 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, marginTop: small ? 0 : 10, opacity: disabled ? 0.6 : 1, alignSelf: small ? 'flex-start' : 'stretch' },
        kind === 'light' && { borderWidth: 1.5, borderColor: C.line }, style]}>
      {icon ? <Ionicons name={icon} size={small ? 15 : 17} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '600', fontSize: small ? 13 : 15 }}>{title}</Text>
    </TouchableOpacity>
  );
};

export const Field = ({ label, error, icon, right, multiline, style, inputStyle, ...p }) => (
  <View style={style}>
    {label ? <Text style={s.label}>{label}</Text> : null}
    <View style={[s.fw, error && { borderColor: C.err }, multiline && { alignItems: 'flex-start' }]}>
      {icon ? <Ionicons name={icon} size={18} color={C.mut} style={multiline ? { marginTop: 12 } : null} /> : null}
      <TextInput placeholderTextColor="#8B9BB2" multiline={multiline} {...p}
        style={[{ flex: 1, paddingVertical: 11, color: C.ink, fontSize: 15 }, multiline && { minHeight: 80, textAlignVertical: 'top' }, inputStyle]} />
      {right}
    </View>
    {error ? <Text style={s.err}>{error}</Text> : null}
  </View>
);

export const Select = ({ label, value, options, onChange, error, placeholder = 'Select' }) => {
  const [open, setOpen] = useState(false);
  return (
    <View>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TouchableOpacity style={[s.fw, { paddingVertical: 13 }, error && { borderColor: C.err }]} onPress={() => setOpen(true)}>
        <Text style={{ flex: 1, color: value ? C.ink : '#8B9BB2', fontSize: 15 }}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={C.mut} />
      </TouchableOpacity>
      {error ? <Text style={s.err}>{error}</Text> : null}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity activeOpacity={1} style={s.mbg} onPress={() => setOpen(false)}>
          <View style={s.sheet}>
            <Text style={{ fontWeight: '700', fontSize: 16, color: C.navy, padding: 14 }}>{label || placeholder}</Text>
            <FlatList data={options} keyExtractor={(x) => x} style={{ maxHeight: 380 }}
              renderItem={({ item }) => (
                <TouchableOpacity style={{ paddingVertical: 13, paddingHorizontal: 16, borderTopWidth: 1, borderColor: '#EDF2F9', flexDirection: 'row' }} onPress={() => { onChange(item); setOpen(false); }}>
                  <Text style={{ flex: 1, color: C.ink, fontSize: 15, fontWeight: item === value ? '700' : '400' }}>{item}</Text>
                  {item === value ? <Ionicons name="checkmark" size={18} color={C.navy} /> : null}
                </TouchableOpacity>
              )} />
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export const Tag = ({ children, kind }) => {
  const k = { ok: [C.okBg, C.ok], w: [C.warnBg, C.warn], e: [C.errBg, C.err], o: ['#FFE9E2', '#C7330C'] }[kind] || [C.sky, C.navy];
  return <View style={{ backgroundColor: k[0], paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, marginRight: 6, marginBottom: 6, alignSelf: 'flex-start' }}><Text style={{ color: k[1], fontSize: 12, fontWeight: '600' }}>{children}</Text></View>;
};
export const statusTag = (st) => <Tag kind={{ approved: 'ok', published: 'ok', pending: 'w', draft: 'w', unpublished: 'w', archived: 'w', rejected: 'e', suspended: 'e', expired: 'e', verified: 'ok', paid: 'w' }[st]}>{st[0].toUpperCase() + st.slice(1)}</Tag>;

export const Avatar = ({ m, size = 44 }) => {
  const [bad, setBad] = useState(false);
  const hue = ((m?.id || 0) * 47) % 360;
  const ini = (m?.name || 'M').split(' ').map((x) => x[0]).slice(0, 2).join('');
  const admin = m?.role === 'BBC Skin Admin';
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: `hsl(${hue},48%,40%)`, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 2, borderColor: '#fff' }}>
      {admin ? <Image source={BBC_LOGO} style={{ width: size, height: size }} /> : m?.img && !bad ? <Image source={{ uri: m.img }} onError={() => setBad(true)} style={{ width: size, height: size }} /> : <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.34 }}>{ini}</Text>}
    </View>
  );
};

export const Chips = ({ items, value, onChange }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10, flexGrow: 0 }} contentContainerStyle={{ gap: 6, paddingVertical: 2 }}>
    {items.map((it) => { const [k, l] = Array.isArray(it) ? it : [it, it]; const on = value === k; return (
      <TouchableOpacity key={k} onPress={() => onChange(k)} style={{ paddingHorizontal: 14, paddingVertical: 7, borderRadius: 18, backgroundColor: on ? C.navy : '#fff', borderWidth: 1, borderColor: on ? C.navy : C.line }}>
        <Text style={{ fontSize: 13, color: on ? '#fff' : C.mut }}>{l}</Text>
      </TouchableOpacity>); })}
  </ScrollView>
);

export const Search = ({ value, onChangeText, placeholder }) => (
  <View style={[s.fw, { backgroundColor: '#fff', marginBottom: 10, ...shadow }]}>
    <Ionicons name="search" size={18} color={C.mut} />
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8B9BB2" style={{ flex: 1, paddingVertical: 12, color: C.ink, fontSize: 15 }} />
  </View>
);

export const Toggle = ({ label, value, onChange, sub }) => (
  <Row style={{ paddingVertical: 8 }}>
    <View style={{ flex: 1 }}><Text style={{ fontWeight: '600', color: C.ink }}>{label}</Text>{sub ? <Text style={{ fontSize: 12.5, color: C.mut }}>{sub}</Text> : null}</View>
    <Switch value={value} onValueChange={onChange} trackColor={{ true: C.navy, false: '#B9C6D6' }} thumbColor="#fff" />
  </Row>
);

export const Tile = ({ icon, color, title, badge, onPress }) => (
  <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={[s.tile, shadow]}>
    <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={icon} size={24} color="#fff" /></View>
    <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.navy, marginTop: 7, textAlign: 'center' }}>{title}</Text>
    {badge ? <View style={s.badge}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}>{badge}</Text></View> : null}
  </TouchableOpacity>
);
export const TileGrid = ({ children }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 6 }}>{children}</View>;

export const Kpi = ({ label, value, color, onPress }) => (
  <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={{ flex: 1, backgroundColor: color, borderRadius: 14, padding: 10, alignItems: 'center' }}>
    <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{value}</Text>
    <Text style={{ color: '#fff', fontSize: 11.5, opacity: 0.9, textAlign: 'center' }}>{label}</Text>
  </TouchableOpacity>
);

export const PoweredBy = () => (
  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24, opacity: 0.85 }}>
    <Text style={{ fontSize: 10.5, letterSpacing: 1, color: C.mut, fontWeight: '600' }}>POWERED BY</Text>
    <Image source={BAL_LOGO} style={{ width: 90, height: 24 }} resizeMode="contain" />
  </View>
);

export const Banner = ({ kind = 'w', icon = 'time', title, sub, onPress }) => {
  const k = { w: [C.warnBg, C.warn], e: [C.errBg, C.err], ok: [C.okBg, C.ok] }[kind];
  return (
    <Card onPress={onPress} style={{ backgroundColor: k[0], borderColor: k[0] }}>
      <Row><Ionicons name={icon} size={22} color={k[1]} /><View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: k[1] }}>{title}</Text>{sub ? <Text style={{ fontSize: 13, color: k[1] }}>{sub}</Text> : null}</View>{onPress ? <Ionicons name="chevron-forward" size={18} color={k[1]} /> : null}</Row>
    </Card>
  );
};

export const Info = ({ icon, label, value }) => (
  <Row style={{ paddingVertical: 7 }}>
    <Ionicons name={icon} size={19} color={C.navy} />
    <View style={{ flex: 1 }}><Text style={{ fontSize: 11.5, color: C.mut }}>{label}</Text><Text style={{ fontWeight: '600', color: C.ink }}>{value || '—'}</Text></View>
  </Row>
);

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 13, marginBottom: 10, ...shadow },
  label: { fontSize: 13, fontWeight: '600', color: C.ink, marginTop: 12, marginBottom: 5, marginLeft: 2 },
  fw: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderColor: '#BCCDE4', backgroundColor: '#F7FAFE', borderRadius: 12, paddingHorizontal: 12 },
  err: { color: C.err, fontSize: 12.5, marginTop: 4, marginLeft: 2 },
  mbg: { flex: 1, backgroundColor: 'rgba(5,15,35,.5)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden' },
  tile: { width: '31%', backgroundColor: '#fff', borderRadius: 16, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: C.line },
  badge: { position: 'absolute', top: 6, right: 10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.acc, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
