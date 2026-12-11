import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';
import { Card, Row, Field, Btn, Hint } from './ui';
import { api } from './api';
import { toast } from './store';
import { DAYS, PLAN_NAME, UPI_ID, inr } from './config';

/**
 * Demo payment flow (no real money moves):
 *  1. the app asks the server for an order — the amount is fixed on the server
 *  2. the member confirms the demo payment
 *  3. the server returns a one-time transaction id; registration / renewal is accepted only with it
 * Admins can alternatively record a cash / bank-transfer payment with a receipt number.
 * To go live later, replace step 2 with a real gateway and verify it on the server (see server/app.py).
 */
export default function Checkout({ amount, purpose = 'register', admin, onPaid }) {
  const [mode, setMode] = useState('online');
  const [ref, setRef] = useState(''); const [err, setErr] = useState('');
  const [order, setOrder] = useState(null); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const open = async () => {
    setBusy(true);
    try { setOrder(await api('POST', '/api/payments/order', { purpose })); } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const confirm = async () => {
    setBusy(true);
    try {
      await new Promise((r) => setTimeout(r, 900));
      const r = await api('POST', '/api/payments/confirm', { order_id: order.order_id });
      setDone({ txn: r.txn, method: 'Demo payment', amt: amount }); setOrder(null);
    } catch (e) { toast(e.message); setOrder(null); }
    setBusy(false);
  };
  const cash = () => { if (ref.trim().length < 4) return setErr('Enter the receipt or reference number'); onPaid({ method: 'Cash / bank transfer', ref: ref.trim(), amt: amount }); };

  return (
    <View>
      <Card style={{ backgroundColor: '#F4F8FE' }}>
        <Row><Ionicons name="shield-checkmark" size={18} color={C.ok} /><Text style={{ fontWeight: '700', color: C.ok }}>Secure checkout</Text><View style={{ flex: 1 }} /><Text style={{ fontSize: 11.5, color: C.mut }}>Verified by the BBC server</Text></Row>
        <Row style={{ marginTop: 8 }}><Text style={{ flex: 1, color: C.mut }}>{PLAN_NAME}</Text><Text style={{ fontWeight: '600' }}>{DAYS} days</Text></Row>
        <Row style={{ marginTop: 4 }}><Text style={{ flex: 1, fontWeight: '700', color: C.navy }}>Total payable</Text><Text style={{ fontWeight: '800', fontSize: 20, color: C.navy }}>{inr(amount)}</Text></Row>
      </Card>

      {admin ? (
        <Row gap={8} style={{ marginBottom: 6 }}>
          {[['online', 'Online payment'], ['cash', 'Cash / transfer']].map(([k, l]) => (
            <TouchableOpacity key={k} onPress={() => { setMode(k); setErr(''); }} style={{ flex: 1, padding: 11, borderRadius: 12, alignItems: 'center', backgroundColor: mode === k ? C.navy : '#fff', borderWidth: 1, borderColor: mode === k ? C.navy : C.line }}><Text style={{ color: mode === k ? '#fff' : C.ink, fontWeight: '600' }}>{l}</Text></TouchableOpacity>))}
        </Row>
      ) : null}

      {done ? (
        <Card style={{ alignItems: 'center' }}>
          <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: C.okBg, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark" size={36} color={C.ok} /></View>
          <Text style={{ fontWeight: '800', fontSize: 18, color: C.ok, marginTop: 8 }}>Payment successful</Text>
          <Text style={{ color: C.mut, fontSize: 12, marginTop: 2 }}>Txn ID {done.txn}</Text>
          <Btn title="Continue" onPress={() => onPaid(done)} style={{ alignSelf: 'stretch' }} />
        </Card>
      ) : mode === 'online' ? (
        <View>
          <Btn title={busy ? 'Please wait…' : 'Pay ' + inr(amount)} icon="lock-closed" disabled={busy} onPress={open} />
          <Hint style={{ textAlign: 'center', marginTop: 8 }}>Demo payment — no real money is charged.</Hint>
        </View>
      ) : (
        <View>
          <Hint>Record a cash or bank-transfer payment received by BBC Skin. UPI ID for transfers: {UPI_ID}</Hint>
          <Field label="Receipt / reference number" placeholder="e.g. RCPT-1042 or UTR number" value={ref} error={err} onChangeText={(v) => { setRef(v); setErr(''); }} />
          <Btn title={'Record payment of ' + inr(amount)} onPress={cash} />
        </View>
      )}

      <Modal visible={!!order} transparent animationType="fade" onRequestClose={() => !busy && setOrder(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(5,15,35,.6)', justifyContent: 'center', padding: 26 }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 20, padding: 22, alignItems: 'center' }}>
            <Ionicons name="card" size={34} color={C.navy} />
            <Text style={{ fontWeight: '800', fontSize: 18, color: C.navy, marginTop: 8 }}>Confirm payment</Text>
            <Text style={{ fontSize: 30, fontWeight: '800', marginVertical: 6 }}>{inr(amount)}</Text>
            <Text style={{ color: C.mut, fontSize: 13 }}>{PLAN_NAME} · {DAYS} days</Text>
            {busy ? <ActivityIndicator color={C.navy} style={{ marginTop: 18 }} /> : (
              <View style={{ alignSelf: 'stretch' }}>
                <Btn title={'Pay ' + inr(amount)} onPress={confirm} />
                <Btn title="Cancel" kind="light" onPress={() => setOrder(null)} />
              </View>)}
            <Hint style={{ textAlign: 'center', marginTop: 8 }}>Demo payment — no real money is charged.</Hint>
          </View>
        </View>
      </Modal>
    </View>
  );
}
