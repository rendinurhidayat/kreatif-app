import { useState } from 'react';
import { Button, Card, ErrorText, Field, T } from './ui';
import { openWhatsApp } from '../lib/kontak';

export function Pesan({ phone = '', templates }: {
  phone?: string;
  templates: { label: string; text: string }[];
}) {
  const [number, setNumber] = useState(phone);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  return <Card>
    <T variant="heading">Pesan WhatsApp</T>
    {templates.map(t => <Button key={t.label} title={t.label} variant="secondary"
      onPress={() => { setDraft(t.text); setError(''); }} />)}
    {draft !== null && <>
      <Field label="Nomor tujuan" value={number} keyboardType="phone-pad" onChangeText={setNumber} />
      <Field label="Tinjau pesan" multiline value={draft} onChangeText={setDraft} />
      <ErrorText>{error}</ErrorText>
      <Button title="Buka di WhatsApp" icon="logo-whatsapp"
        disabled={!draft.trim() || number.replace(/\D/g, '').length < 8}
        onPress={() => openWhatsApp(number, draft).catch(() => setError('WhatsApp tidak bisa dibuka.'))} />
      <Button title="Tutup" variant="secondary" onPress={() => setDraft(null)} />
    </>}
  </Card>;
}
