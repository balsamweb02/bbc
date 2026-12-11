import React from 'react';
import { View, Text, Image } from 'react-native';
import { C } from './theme';
import { Card, Row, Avatar, Tag } from './ui';
import { MONTHS, dayLabel } from './config';
import { Ionicons } from '@expo/vector-icons';

export const DateBox = ({ date }) => (
  <View style={{ width: 50, borderRadius: 12, backgroundColor: C.sky, alignItems: 'center', paddingVertical: 6 }}>
    <Text style={{ fontSize: 19, fontWeight: '800', color: C.navy }}>{date.slice(8, 10)}</Text>
    <Text style={{ fontSize: 11, color: C.mut, textTransform: 'uppercase' }}>{MONTHS[+date.slice(5, 7) - 1]}</Text>
  </View>
);

export const EvCard = ({ e, onPress, me }) => (
  <Card onPress={onPress} style={{ overflow: 'hidden' }}>
    {e.poster ? <Image source={{ uri: e.poster }} style={{ height: 110, marginHorizontal: -13, marginTop: -13, marginBottom: 10 }} /> : null}
    <Row>
      <DateBox date={e.date} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.ink }} numberOfLines={1}>{e.t}</Text>
        <Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={1}>{e.time} · {e.mode}</Text>
        <Text style={{ color: C.mut, fontSize: 12.5 }} numberOfLines={1}>{e.loc}</Text>
      </View>
      {me && e.regs.includes(me) ? <Tag kind="ok">Going</Tag> : <Ionicons name="chevron-forward" size={18} color={C.mut} />}
    </Row>
  </Card>
);

export const AnnCard = ({ a }) => (
  <Card style={{ borderLeftWidth: 4, borderLeftColor: C.acc }}>
    <Text style={{ fontWeight: '700', color: C.ink }}>{a.t}</Text>
    <Text style={{ fontSize: 14, color: C.ink, marginTop: 3 }}>{a.b}</Text>
    <Row style={{ marginTop: 8 }} gap={8}><Tag kind="o">BBC Skin</Tag><Text style={{ fontSize: 12, color: C.mut }}>{dayLabel(a.d)}</Text></Row>
  </Card>
);

export const MemberCard = ({ m, onPress, extra }) => (
  <Card onPress={onPress}>
    <Row>
      <Avatar m={m} size={56} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', fontSize: 15, color: C.ink }} numberOfLines={1}>{m.name}</Text>
        <Text style={{ color: C.mut, fontSize: 13 }} numberOfLines={1}>{m.desig} · {m.biz}</Text>
        <Row gap={4} style={{ marginTop: 2 }}><Ionicons name="location" size={12} color={C.mut} /><Text style={{ color: C.mut, fontSize: 12.5 }}>{m.loc}</Text></Row>
      </View>
      {extra}
    </Row>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}><Tag>{m.ind}</Tag></View>
  </Card>
);
