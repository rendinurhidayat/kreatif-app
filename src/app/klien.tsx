import { useRole } from '../lib/peran';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { Button, Card, ErrorText, Field, LoadingCards, Page, T, Row, Segmented } from '../components/ui';
import { getMyTeam, statusLabel, type Project } from '../lib/proyek';
import { waNumber } from '../lib/kontak';
import { supabase } from '../lib/supabase';
import { Pesan } from '../components/pesan';
import { totals, type Invoice } from '../lib/invoice';
import { isActiveProject } from '../lib/production-status';
import { rupiah, formatDate } from '../lib/keuangan';
import { useColors } from '../lib/theme';

export default function Klien() {
  const { ready, isPkl, failure, retry } = useRole();
  const c = useColors();
  const { width } = useWindowDimensions();
  const desktop = width >= 1000;
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [filter, setFilter] = useState<'all'|'active'|'due'>('all');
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
      const inv = await supabase.from('invoices').select('*');
      if (inv.error) throw inv.error;
      if (live) {
        setJobs(data as Project[]);
        setInvoices((inv.data ?? []) as Invoice[]);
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
  const payment = (list: Project[]) => {
    const ids = new Set(list.map(j=>j.id));
    const matching = invoices.filter(i=>i.project_id && ids.has(i.project_id));
    return { total: matching.reduce((n,i)=>n+totals(i).total,0), due:matching.filter(i=>i.status!=='lunas').reduce((n,i)=>n+totals(i).due,0), count:matching.length };
  };
  const results = [...contacts].filter(([key, list]) => key.includes(q) ||
    list.some(j => [j.client, j.title, j.client_phone].join(' ').toLowerCase().includes(q))).filter(([,list])=>filter==='all'||(filter==='active'?list.some(j=>isActiveProject(j.status)):payment(list).due>0));
  return (
    <Page title="Direktori klien">
      <Field label="Cari klien" placeholder="Nama, nomor HP, atau job" value={search} onChangeText={setSearch} />
      <Segmented value={filter} onChange={setFilter} options={[{value:'all',label:'Semua'},{value:'active',label:'Aktif'},{value:'due',label:'Tagihan tersisa'}]} />
      <T variant="small">{results.length} kontak dari riwayat job tim · kontak terbaru di atas</T>
      <ErrorText>{error}</ErrorText>
      {loading && <LoadingCards label="Memuat kontak…" />}
      {!loading && !error && !results.length && <T>{q ? 'Kontak tidak ditemukan.' : 'Isi nama klien di job pertama untuk membuat kontak.'}</T>}
      {team && <Button title="Buat job untuk klien baru" onPress={() => router.push({ pathname: '/proyek/form', params: { team } })} />}
      <View style={{ flexDirection: desktop?'row':'column', flexWrap: 'wrap', gap: 12 }}>
      {results.map(([key, list]) => {
        const first = list[0];
        const phone = first.client_phone || '';
        const name = list.find(j => j.client)?.client || '';
        const pay = payment(list);
        return (
          <View key={key} style={{ gap: 8, width: desktop?'48%':'100%' }}>
            <Card onPress={() => expand(expanded === key ? '' : key)}>
              <T variant="heading">{name || phone}</T>
              {!!pay.count && <Row style={{justifyContent:'space-between'}}><T variant="small">Total {rupiah(pay.total)}</T><T color={pay.due?c.warning:c.income} variant="small">{pay.due?'Sisa '+rupiah(pay.due):'Lunas'}</T></Row>}
              <T variant="small">{phone || 'Tanpa nomor'} · {list.length} job · {expanded === key ? 'Tutup' : 'Lihat riwayat'}</T>
            </Card>
            {expanded === key && <>
              <Button title="Buat job lagi" variant="secondary" onPress={() => router.push({
                pathname: '/proyek/form', params: { team, source: (list.find(j => j.client) ?? first).id },
              })} />
              {!!phone && <Pesan phone={phone} templates={[{label:'Tinjau WhatsApp',text:'Halo '+name+', salam dari STUDIO 8.'}]} />}
              {list.map(j => <Card key={j.id} onPress={() => router.push(`/proyek/${j.id}`)}>
                <T>{j.title}</T>
                <T color={c.accent} variant="small">{statusLabel(j.status)}{j.shoot_date ? ' · ' + formatDate(j.shoot_date) : ''}</T>
              </Card>)}
            </>}
          </View>
        );
      })}
      </View>
    </Page>
  );
}
