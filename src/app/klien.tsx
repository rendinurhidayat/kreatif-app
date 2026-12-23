import { useRole } from '../lib/peran';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, ErrorText, Field, Page, T } from '../components/ui';
import { getMyTeam, statusLabel, type Project } from '../lib/proyek';
import { openWhatsApp, waNumber } from '../lib/kontak';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/keuangan';
import { useColors } from '../lib/theme';

export default function Klien() {
  const { ready, isPkl, failure, retry } = useRole();
  const c = useColors();
  const [team, setTeam] = useState('');
  const [jobs, setJobs] = useState<Project[]>([]);
  const [search, setSearch] = useState('');
  const [expanded, expand] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    if (!ready || isPkl) return;
    let live = true;
    async function load() {
      const group = await getMyTeam();
      if (!group) throw new Error('Gabung ke tim terlebih dahulu.');
      const { data, error } = await supabase.from('projects').select('*')
        .eq('team_id', group.id).order('created_at', { ascending: false });
      if (error) throw error;
      if (live) {
        setJobs(data as Project[]);
        setTeam(group.id);
        setError('');
      }
    }
    load().catch(e => { if (live) setError(e.message); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [ready, isPkl]));
  if (failure && !ready) return <Page title="Klien"><Button title="Coba lagi" onPress={retry} /></Page>;
  if (!ready || isPkl) return <Page title="Klien"><T>{ready ? "Direktori hanya untuk kru studio." : "Memuat peran…"}</T></Page>;

  const contacts = new Map<string, Project[]>();
  for (const job of jobs) {
    const name = job.client?.trim().toLowerCase() || '';
    const phone = job.client_phone ? waNumber(job.client_phone) : '';
    if (!name && !phone) continue;
    const id = phone || 'name:' + name;
    const entries = contacts.get(id) ?? [];
    entries.push(job);
    contacts.set(id, entries);
  }
  const q = search.toLowerCase().trim();
  const results = [...contacts].filter(([key, list]) => key.includes(q) ||
    list.some(j => [j.client, j.title, j.client_phone].join(' ').toLowerCase().includes(q)));
  return (
    <Page title="Klien">
      <Field label="Cari klien" placeholder="Nama, nomor HP, atau job" value={search} onChangeText={setSearch} />
      <T variant="small">{results.length} kontak dari riwayat job tim · kontak terbaru di atas</T>
      <ErrorText>{error}</ErrorText>
      {loading && <T>Memuat kontak…</T>}
      {!loading && !error && !results.length && <T>{q ? 'Kontak tidak ditemukan.' : 'Isi nama klien di job pertama untuk membuat kontak.'}</T>}
      {team && <Button title="Buat job untuk klien baru" onPress={() => router.push({ pathname: '/proyek/form', params: { team } })} />}
      {results.map(([key, list]) => {
        const first = list[0];
        const phone = first.client_phone || '';
        const name = list.find(j => j.client)?.client || '';
        return (
          <View key={key} style={{ gap: 8 }}>
            <Card onPress={() => expand(expanded === key ? '' : key)}>
              <T variant="heading">{name || phone}</T>
              <T variant="small">{phone || 'Tanpa nomor'} · {list.length} job · {expanded === key ? 'Tutup' : 'Lihat riwayat'}</T>
            </Card>
            {expanded === key && <>
              <Button title="Buat job lagi" variant="secondary" onPress={() => router.push({
                pathname: '/proyek/form', params: { team, source: (list.find(j => j.client) ?? first).id },
              })} />
              {!!phone && <Button title="Buka WhatsApp" icon="logo-whatsapp" onPress={() => openWhatsApp(phone, 'Halo ' + name + ', salam dari STUDIO 8.').catch(() => setError('WhatsApp tidak bisa dibuka.'))} />}
              {list.map(j => <Card key={j.id} onPress={() => router.push(`/proyek/${j.id}`)}>
                <T>{j.title}</T>
                <T color={c.accent} variant="small">{statusLabel(j.status)}{j.shoot_date ? ' · ' + formatDate(j.shoot_date) : ''}</T>
              </Card>)}
            </>}
          </View>
        );
      })}
    </Page>
  );
}
