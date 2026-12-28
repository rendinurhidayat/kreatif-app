import { ACADEMY_ENABLED } from '../lib/academy-preview-mode';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Group, GroupLabel, Hero, SubPage } from '../components/subpage';
import { Avatar, Button, ErrorText, Field, FormSection, Row, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { success } from '../lib/haptic';
import { getMyTeam, loadMembers, type Member, type Team } from '../lib/proyek';
import { supabase } from '../lib/supabase';
import { fonts, radius, space, useColors } from '../lib/theme';
import { showAlert } from '../lib/dialog';

export default function Tim() {
  const { session } = useAuth();
  const me = session?.user.id;
  const c = useColors();
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const t = await getMyTeam();
    setTeam(t);
    if (t) {
      setName(t.name);
      
      // 1. Ambil data profil anggota (nama lengkap, avatar, dll) dari lib/proyek
      const fetchedMembers = await loadMembers(t.id);
      
      // 2. Ambil data role langsung dari tabel team_members
      const { data: roleData } = await supabase
        .from('team_members')
        .select('user_id, role')
        .eq('team_id', t.id);

      // 3. Gabungkan keduanya secara akurat
      const merged = fetchedMembers.map((m) => {
        const found = roleData?.find((r) => r.user_id === m.user_id);
        return { 
          ...m, 
          role: found?.role || 'member' 
        };
      });

      setMembers(merged);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!team)
    return (
      <SubPage title="Tim & Akses PKL" subtitle="Atur anggota dan anak magang">
        <ActivityIndicator color={c.muted} style={{ marginTop: space.xl }} />
      </SubPage>
    );
  const isOwner = team.owner_id === me;

  async function rename() {
    const { error } = await supabase.from('teams').update({ name: name.trim() }).eq('id', team!.id);
    if (error) setError(error.message);
    else {
      success();
      setMessage('Nama tim berhasil disimpan.');
    }
  }

  async function invite() {
    setError(null);
    setMessage(null);
    const { data, error } = await supabase.rpc('invite_member', { t: team!.id, member_email: email });
    if (error) setError(error.message);
    else if (data !== 'ok') setError(data as string);
    else {
      success();
      setMessage('Undangan berhasil dikirim.');
      setEmail('');
      load();
    }
  }

  async function toggleRole(userId: string, currentRole: string) {
    const newRole = currentRole === 'pkl' ? 'member' : 'pkl';
    
    const { error } = await supabase
      .from('team_members')
      .update({ role: newRole })
      .eq('team_id', team!.id)
      .eq('user_id', userId);

    if (error) {
      showAlert('Gagal', error.message);
    } else {
      success();
      load();
    }
  }

  function remove(m: Member) {
    const self = m.user_id === me;
    showAlert(self ? 'Keluar dari tim?' : `Keluarkan ${m.full_name || 'anggota'}?`, undefined, [
      { text: 'Batal', style: 'cancel' },
      {
        text: self ? 'Keluar' : 'Keluarkan',
        style: 'destructive',
        onPress: async () => {
          await supabase.from('team_members').delete().eq('team_id', team!.id).eq('user_id', m.user_id);
          if (self) router.back();
          else load();
        },
      },
    ]);
  }

  const pklCount = members.filter((m) => (m as any).role === 'pkl').length;

  return (
    <SubPage
      title="Tim & Akses PKL"
      subtitle="Atur anggota dan anak magang"
      onRefresh={load}
    >
      {/* Kartu nama tim */}
      <Hero>
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 14 }}>Nama tim / studio</Text>
        {isOwner ? (
          <View style={{ gap: space.sm }}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Nama tim"
              placeholderTextColor="rgba(255,255,255,0.5)"
              style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                color: '#FFFFFF',
                borderRadius: radius.md,
                paddingHorizontal: space.md,
                paddingVertical: 10,
                fontSize: 18,
                fontWeight: '700',
                fontFamily: fonts.text,
              }}
            />
            {name.trim() !== team.name && (
              <Pressable
                onPress={rename}
                style={({ pressed }) => ({
                  backgroundColor: '#FFFFFF',
                  borderRadius: radius.md,
                  paddingVertical: 10,
                  alignItems: 'center',
                  opacity: pressed ? 0.8 : 1,
                })}
              >
                <T color="#101614" style={{ fontWeight: '700', fontSize: 14 }}>
                  Simpan nama tim
                </T>
              </Pressable>
            )}
          </View>
        ) : (
          <Text style={{ color: '#FFFFFF', fontFamily: fonts.text, fontSize: 24, fontWeight: '700' }}>{team.name}</Text>
        )}
        <View
          style={{
            flexDirection: 'row',
            marginTop: space.xs,
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderRadius: radius.md,
            paddingVertical: space.md,
          }}
        >
          <HeroStat label="Anggota" value={String(members.length - pklCount)} />
          <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
          <HeroStat label="Anak PKL" value={String(pklCount)} />
        </View>
      </Hero>
      {message && (
        <T variant="small" color={c.income}>
          {message}
        </T>
      )}

      {isOwner && ACADEMY_ENABLED && <Button title="Kelola STUDIO 8 Academy" icon="school-outline" variant="secondary" onPress={()=>router.push('/academy-live')} />}
      {/* Daftar anggota */}
      <View style={{ gap: space.sm }}>
        <GroupLabel text={`Anggota (${members.length})`} />
        <Group>
          {members.map((m, index) => {
            const isOwnerUser = m.user_id === team.owner_id;
            const self = m.user_id === me;
            const isPkl = (m as any).role === 'pkl';
            const displayNameText = m.full_name || 'Tanpa nama';
            const roleTone = isOwnerUser
              ? { label: 'Pemilik', color: c.accent, soft: c.pastelBlue }
              : isPkl
                ? { label: 'PKL', color: c.plum, soft: c.pastelPlum }
                : { label: 'Anggota', color: c.teal, soft: c.pastelTeal };

            return (
              <View
                key={m.user_id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: space.md,
                  padding: space.md,
                  borderBottomWidth: index === members.length - 1 ? 0 : 0.5,
                  borderBottomColor: c.border,
                }}
              >
                <Avatar name={displayNameText} uri={m.avatar_url} size={40} />
                <View style={{ flex: 1, gap: 4, minWidth: 0 }}>
                  <T style={{ fontWeight: '600', fontSize: 15 }} numberOfLines={1}>
                    {displayNameText}
                    {self ? ' (kamu)' : ''}
                  </T>
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: radius.pill,
                      backgroundColor: roleTone.soft,
                    }}
                  >
                    <T variant="small" color={roleTone.color} style={{ fontWeight: '700', fontSize: 11.5 }}>
                      {roleTone.label}
                    </T>
                  </View>
                </View>

                {!isOwnerUser && isOwner && (
                  <Pressable
                    onPress={() => toggleRole(m.user_id, (m as any).role)}
                    hitSlop={4}
                    style={({ pressed }) => ({
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                      borderRadius: radius.pill,
                      backgroundColor: c.surface,
                      opacity: pressed ? 0.6 : 1,
                    })}
                  >
                    <T variant="small" color={c.text} style={{ fontSize: 12, fontWeight: '600' }}>
                      {isPkl ? 'Jadikan anggota' : 'Jadikan PKL'}
                    </T>
                  </Pressable>
                )}

                {(isOwner || self) && !isOwnerUser && (
                  <Pressable
                    onPress={() => remove(m)}
                    hitSlop={4}
                    style={({ pressed }) => ({
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      backgroundColor: c.expenseSoft,
                      justifyContent: 'center',
                      alignItems: 'center',
                      opacity: pressed ? 0.6 : 1,
                    })}
                  >
                    <Ionicons name={self ? 'log-out-outline' : 'trash-outline'} size={16} color={c.expense} />
                  </Pressable>
                )}
              </View>
            );
          })}
        </Group>
        {isOwner && (
          <Row style={{ gap: 6, paddingHorizontal: 4 }}>
            <Ionicons name="information-circle-outline" size={14} color={c.muted} />
            <T variant="small" style={{ flex: 1 }}>
              {ACADEMY_ENABLED?'Anak PKL hanya melihat Academy dan portal absensi, logbook, serta tugasnya sendiri.':'Anak PKL hanya melihat portal absensi, logbook, dan tugasnya sendiri.'}
            </T>
          </Row>
        )}
      </View>

      {/* Undang anggota */}
      {isOwner && (
        <FormSection icon="person-add-outline" title="Undang anggota" hint="Orangnya harus sudah daftar di STUDIO 8">
          <Field
            label="Email"
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
            placeholder="email@domain.com"
          />
          <ErrorText>{error}</ErrorText>
          <Button title="Kirim undangan" icon="paper-plane-outline" variant="accent" onPress={invite} disabled={email.trim() === ''} />
        </FormSection>
      )}
    </SubPage>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fonts.text, fontSize: 11.5 }}>{label}</Text>
      <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 16 }}>{value}</Text>
    </View>
  );
}

