import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useState } from 'react';
import { Card, IconButton, Row, T } from './ui';
import { interval, overlaps } from '../lib/jadwal';
import { formatDate, today } from '../lib/keuangan';
import { addDays, type Project, type Member } from '../lib/proyek';
import { isActiveProject } from '../lib/production-status';
import { radius, space, useColors } from '../lib/theme';

const dayMs = 86400000;
const label = (iso: string) => ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][new Date(iso + 'T00:00:00Z').getUTCDay()];

export function CrewWeek({ projects, members }: { projects: Project[]; members: Record<string, Member> }) {
  const c = useColors();
  const now = today();
  const [start, setStart] = useState(() => addDays(now, -((new Date(now+'T00:00:00Z').getUTCDay()+6)%7)));
  const dates = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const active = projects.filter(p => isActiveProject(p.status) && p.shoot_date);
  const crew = [...new Set([...Object.keys(members), ...active.flatMap(p => (p.project_crew ?? []).map(m => m.user_id))])];
  const rows = [...crew, 'unassigned'];
  const isAssigned = (p: Project, id: string) => id === 'unassigned' ? !p.project_crew?.length : p.project_crew?.some(m => m.user_id === id);
  const occurs = (p: Project, date: string) => {
    const time = interval(p); const d = Date.parse(date);
    return !!time && time[0] < d + dayMs && time[1] > d;
  };
  const conflicts = new Set<string>();
  crew.forEach(id => {
    const assigned = active.filter(p => isAssigned(p,id));
    assigned.forEach((p,i) => assigned.slice(i+1).forEach(q => {
      if (overlaps(p,q) && dates.some(d => occurs(p,d) && occurs(q,d))) {
        conflicts.add(id+':'+p.id); conflicts.add(id+':'+q.id);
      }
    }));
  });
  return <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 100 }}>
    <Row style={{ justifyContent:'space-between' }}>
      <IconButton name="chevron-back" onPress={() => setStart(addDays(start,-7))}/>
      <T variant="heading">{formatDate(start)} – {formatDate(dates[6])}</T>
      <IconButton name="chevron-forward" onPress={() => setStart(addDays(start,7))}/>
    </Row>
    {!!conflicts.size && <Card tone={c.expenseSoft}><T color={c.expense} variant="heading">Bentrok penugasan kru</T><T>Periksa job bertanda bentrok sebelum menyimpan perubahan jadwal.</T></Card>}
    <ScrollView horizontal>
      <View style={{ minWidth: 1120, borderWidth: 1, borderColor: c.border, borderRadius: radius.md, overflow:'hidden' }}>
        <Row style={{ gap: 0, backgroundColor: c.surface }}>
          <View style={{ width: 160, padding: 10 }}><T variant="small">Kru</T></View>
          {dates.map(date => <View key={date} style={{ width: 140, padding: 10 }}><T color={date===now ? c.accent : c.text}>{label(date)} {date.slice(8)}</T></View>)}
        </Row>
        {rows.map(id => <Row key={id} style={{ gap:0, alignItems:'stretch', borderTopWidth:1, borderColor:c.border }}>
          <View style={{ width:160, padding:10 }}><T>{id==='unassigned'?'Belum ada kru':members[id]?.full_name || 'Kru'}</T></View>
          {dates.map(date => <View key={date} style={{ width:140, minHeight:76, padding:5, gap:5, borderLeftWidth:1, borderColor:c.border }}>
            {active.filter(p=>isAssigned(p,id)&&occurs(p,date)).map(p => {
              const conflict = conflicts.has(id+':'+p.id);
              return <Pressable key={p.id} onPress={()=>router.push(`/proyek/${p.id}`)} style={{ borderRadius:radius.sm, padding:8, gap:4, backgroundColor:conflict?c.expenseSoft:c.pastelBlue }}>
                <T variant="small" color={conflict?c.expense:c.accent}>{conflict?'Bentrok · ':''}{p.shoot_time?.slice(0,5) || 'Jam belum ada'}</T><T>{p.title}</T>
              </Pressable>;
            })}
          </View>)}
        </Row>)}
      </View>
    </ScrollView>
    <T variant="small">Menampilkan penugasan yang dapat diakses akun ini. Ketuk job untuk melihat detail atau mengubah jadwal.</T>
  </ScrollView>;
}
