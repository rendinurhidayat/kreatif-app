import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { SubPage } from '../components/subpage';
import { Button, ErrorText, Field, FormSection } from '../components/ui';
import { useAuth } from '../lib/auth';
import { success } from '../lib/haptic';
import { DEFAULT_TERMS, getBusiness } from '../lib/invoice';
import { supabase } from '../lib/supabase';

export default function Profil() {
  const { session } = useAuth();
  const user = session?.user;
  const [name, setName] = useState(user?.user_metadata?.full_name ?? '');
  const [business, setBusiness] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');
  const [payment, setPayment] = useState('');
  const [terms, setTerms] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getBusiness().then((b) => {
      setBusiness(b.business_name ?? '');
      setContact(b.contact ?? '');
      setAddress(b.address ?? '');
      setPayment(b.payment_info ?? '');
      setTerms(b.terms ?? DEFAULT_TERMS);
    });
  }, []);

  async function save() {
    if (!user) return;
    setBusy(true);
    setError(null);
    const fullName = name.trim();
    // Nama tampil untuk tim disimpan di profil dan data login
    const [a, b, c] = await Promise.all([
      supabase.auth.updateUser({ data: { full_name: fullName } }),
      supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id),
      supabase.from('business_settings').upsert({
        owner_id: user.id,
        business_name: business.trim() || null,
        contact: contact.trim() || null,
        address: address.trim() || null,
        payment_info: payment.trim() || null,
        terms: terms.trim() || null,
        updated_at: new Date().toISOString(),
      }),
    ]);
    setBusy(false);
    const err = a.error ?? b.error ?? c.error;
    if (err) setError(err.message);
    else {
      success();
      router.back();
    }
  }

  return (
    <SubPage title="Profil dan Usaha" subtitle="Data ini dipakai di invoice dan terlihat oleh tim">
      <FormSection icon="person-outline" title="Tentang kamu" hint="Nama yang dilihat anggota tim">
        <Field label="Nama kamu" value={name} onChangeText={setName} />
      </FormSection>
      <FormSection icon="storefront-outline" title="Usaha" hint="Tampil di bagian atas invoice">
        <Field label="Nama usaha" placeholder="Misal: Ongstoree Visual" value={business} onChangeText={setBusiness} />
        <Field
          label="Kontak"
          placeholder="WhatsApp, email, Instagram"
          multiline
          value={contact}
          onChangeText={setContact}
        />
        <Field label="Alamat" placeholder="Opsional" multiline value={address} onChangeText={setAddress} />
      </FormSection>
      <FormSection icon="card-outline" title="Pembayaran" hint="Rekening tujuan transfer klien">
        <Field
          label="Info pembayaran"
          placeholder="Misal: BCA 1234567890 a.n. Rendi"
          multiline
          value={payment}
          onChangeText={setPayment}
        />
      </FormSection>
      <FormSection icon="document-text-outline" title="Terms and Conditions" hint="Satu poin per baris, otomatis ikut di invoice baru">
        <Field
          label="Isi terms bawaan"
          multiline
          value={terms}
          onChangeText={setTerms}
          style={{ minHeight: 200, fontSize: 14 }}
        />
        <Button title="Pakai teks bawaan" icon="refresh" variant="secondary" onPress={() => setTerms(DEFAULT_TERMS)} />
      </FormSection>
      <ErrorText>{error}</ErrorText>
      <Button title="Simpan perubahan" icon="checkmark" variant="accent" onPress={save} loading={busy} />
    </SubPage>
  );
}
