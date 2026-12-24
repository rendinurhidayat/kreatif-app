import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../lib/auth';
import { getMyTeam } from '../lib/proyek';
import { stageAssistantDraft, validateAssistantDraft, type AssistantDraft } from '../lib/assistant-draft';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton, IconTile, RoundButton } from '../components/subpage';
import { Row, SafeTop, T } from '../components/ui';
import { tap } from '../lib/haptic';
import { supabase } from '../lib/supabase';
import { fonts, radius, space, useColors } from '../lib/theme';

type Msg = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUri?: string;
  time: string;
  draft?: AssistantDraft;
};

export default function Asisten() {
  const c = useColors();
  const uid = useAuth().session?.user.id;
  const sending = useRef(false);
  const openingDraft = useRef(false);
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<Msg>>(null);

  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState('');
  const [selectedImage, setSelectedImage] = useState<{
    uri: string;
    base64: string;
    mimeType: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Otomatis scroll ke pesan paling bawah saat keyboard muncul
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => {
        setTimeout(() => list.current?.scrollToEnd({ animated: true }), 120);
      }
    );
    return () => showSub.remove();
  }, []);

  function getNowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function prepareWaTemplate() {
    tap();
    setText('Tolong jadwalkan proyek baru dari chat WhatsApp ini:\n\n');
  }

  const quickCards = [
    {
      icon: 'logo-whatsapp' as const,
      title: 'Input Jadwal WA',
      sub: 'Format chat otomatis',
      tone: 'rgba(16, 185, 129, 0.14)',
      color: '#10B981',
      action: prepareWaTemplate,
    },
    {
      icon: 'calendar' as const,
      title: 'Deadline & Job',
      sub: 'Cek jadwal minggu ini',
      tone: c.pastelIndigo,
      color: c.indigo,
      action: () => send('Proyek apa saja yang jadwal shooting atau deadline-nya minggu ini?'),
    },
    {
      icon: 'pie-chart' as const,
      title: 'Laba Bulan Ini',
      sub: 'Ringkasan kas bisnis',
      tone: 'rgba(245, 158, 11, 0.14)',
      color: '#F59E0B',
      action: () => send('Berapa laba bersih dan ringkasan keuangan bisnis bulan ini?'),
    },
    {
      icon: 'receipt' as const,
      title: 'Cek Tagihan',
      sub: 'Invoice belum lunas',
      tone: 'rgba(239, 68, 68, 0.14)',
      color: c.expense,
      action: () => send('Invoice mana saja yang belum dibayar atau belum lunas?'),
    },
  ];

  async function openDraft(draft: AssistantDraft) {
    if (!uid || openingDraft.current) return;
    openingDraft.current = true;
    try {
      const team = await getMyTeam();
      if (!team) throw new Error('Buat atau gabung tim sebelum membuat job.');
      router.push({ pathname: '/proyek/form', params: { team: team.id, draft: stageAssistantDraft(uid, draft) } });
    } catch (e) { setError((e as Error).message); }
    finally { openingDraft.current = false; }
  }

  async function pickImage() {
    tap();
    try {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.75,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      if (!asset.base64 || asset.base64.length > 5_500_000) throw new Error('Gambar terlalu besar atau tidak dapat dibaca. Pilih gambar maksimal 4 MB.');
      const base64 = asset.base64;
      const mimeType = base64.startsWith('/9j/') ? 'image/jpeg' : base64.startsWith('iVBORw0KGgo') ? 'image/png' : base64.startsWith('UklGR') ? 'image/webp' : null;
      if (!mimeType) throw new Error('Format gambar belum didukung. Pilih JPG, PNG, atau WebP.');
      setSelectedImage({ uri: asset.uri, base64, mimeType });
      setError(null);
    }
    } catch (e) { setError((e as Error).message); }
  }

  async function send(content: string) {
    const question = content.trim();
    if ((!question && !selectedImage) || sending.current) return;
    if (question.length > 4000) { setError('Pesan terlalu panjang (maksimal 4.000 karakter).'); return; }
    sending.current = true;
    tap();

    const userMessageContent =
      question || 'Tolong baca screenshot chat WhatsApp ini dan buat draf jadwal proyek untuk saya tinjau.';

    const userMsg: Msg = {
      id: `${Date.now()}-u`,
      role: 'user',
      content: userMessageContent,
      imageUri: selectedImage?.uri,
      time: getNowTime(),
    };

    const next: Msg[] = [...messages, userMsg];
    setMessages(next);

    const imgPayload = selectedImage
      ? { base64: selectedImage.base64, mimeType: selectedImage.mimeType }
      : undefined;

    setText('');
    setSelectedImage(null);
    setError(null);
    setBusy(true);

    let data: { reply?: string; error?: string; draft?: unknown } | null = null;
    let reason: string | undefined;

    try {
      const res = await supabase.functions.invoke<{ reply?: string; error?: string; draft?: unknown }>('asisten', {
        body: {
          messages: next.slice(-19).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })),
          image: imgPayload,
        },
        timeout: 60000,
      });
      data = res.data;
      reason = data?.error;
      if (res.error) {
        const status = (res.error as { context?: Response }).context?.status;
        const body = await (res.error as { context?: Response }).context?.json?.().catch(() => null);
        reason =
          body?.error ??
          (status === 404
            ? 'Fungsi "asisten" belum ada di Supabase. Deploy dulu lewat Edge Functions.'
            : `Asisten error${status ? ` ${status}` : ''}: ${res.error.message}`);
      }
    } catch (e) {
      reason = `Tidak ada respons dari asisten (${(e as Error).message}). Cek koneksi internetmu.`;
    } finally {
      sending.current = false;
      setBusy(false);
    }

    if (reason || !data?.reply) {
      setError(reason ?? 'Tidak ada jawaban.');
      setMessages(messages);
      setText(question);
      setSelectedImage(selectedImage);
      return;
    }

    const cleanText = data.reply.replace(/\*\*/g, '').trim();
    const draft = validateAssistantDraft(data.draft);

    const botMsg: Msg = {
      id: `${Date.now()}-a`,
      role: 'assistant',
      content: cleanText,
      time: getNowTime(),
      draft: draft ?? undefined,
    };

    setMessages([...next, botMsg]);
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: c.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <SafeTop />
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header Subpage STUDIO 8 */}
      <Row
        style={{
          paddingHorizontal: space.lg,
          paddingVertical: space.sm,
          gap: space.md,
          borderBottomWidth: 0.5,
          borderBottomColor: c.border,
        }}
      >
        <BackButton />
        <IconTile icon="sparkles" tone={c.pastelIndigo} color={c.indigo} size={36} />
        <View style={{ flex: 1 }}>
          <Row style={{ gap: 8 }}>
            <T variant="heading">Asisten AI</T>
            <View
              style={{
                backgroundColor: c.pastelIndigo,
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: radius.pill,
              }}
            >
              <T style={{ fontSize: 10, fontWeight: '700', color: c.indigo }}>AGENT</T>
            </View>
          </Row>
          <T variant="small" numberOfLines={1}>
            Draf jadwal dari chat WA, proyek & laporan kas
          </T>
        </View>
        {messages.length > 0 && (
          <RoundButton
            icon="refresh"
            label="Baru"
            onPress={() => {
              if (sending.current) return;
              tap();
              setMessages([]);
              setSelectedImage(null);
              setText('');
              setError(null);
            }}
          />
        )}
      </Row>

      {/* Area Percakapan / Empty State */}
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{
          padding: space.lg,
          gap: space.md,
          flexGrow: 1,
          paddingBottom: space.xl,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <Animated.View
            entering={FadeInDown.duration(300)}
            style={{ flex: 1, justifyContent: 'center', gap: space.lg, paddingVertical: space.sm }}
          >
            {/* Bento Grid 2x2 Menu Pintasan */}
            <View style={{ gap: space.sm }}>
              <T variant="small" style={{ fontWeight: '700', letterSpacing: 0.5 }}>
                PINTASAN CEPAT
              </T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {quickCards.map((item, idx) => (
                  <Pressable
                    key={idx}
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={item.action}
                    style={({ pressed }) => ({
                      flexBasis: '46%',
                      flexGrow: 1,
                      backgroundColor: c.surface,
                      borderRadius: radius.md,
                      padding: space.md,
                      gap: space.sm,
                      opacity: pressed ? 0.85 : 1,
                    })}
                  >
                    <IconTile icon={item.icon} tone={item.tone} color={item.color} size={36} />
                    <View style={{ gap: 2 }}>
                      <T style={{ fontWeight: '600', fontSize: 14 }}>{item.title}</T>
                      <T variant="small" numberOfLines={1}>
                        {item.sub}
                      </T>
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Daftar Saran Pertanyaan */}
            <View style={{ gap: space.xs }}>
              <T variant="small" style={{ fontWeight: '700', letterSpacing: 0.5, marginBottom: 2 }}>
                IDE & PERTANYAAN LAINNYA
              </T>
              {[
                'Buatkan pesan tagihan sopan untuk klien',
                'Ide konsep & daftar shot untuk dokumentasi wisuda',
              ].map((q) => (
                <Pressable
                  key={q}
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => send(q)}
                  style={({ pressed }) => ({
                    backgroundColor: c.surface,
                    borderRadius: radius.md,
                    paddingHorizontal: space.lg,
                    paddingVertical: 14,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    opacity: pressed ? 0.8 : 1,
                  })}
                >
                  <T style={{ fontSize: 13, flex: 1, paddingRight: space.sm }}>{q}</T>
                  <Ionicons name="chevron-forward" size={16} color={c.muted} />
                </Pressable>
              ))}
            </View>
          </Animated.View>
        }
        renderItem={({ item }) => {
          const mine = item.role === 'user';
          return (
            <Animated.View
              entering={FadeInDown.duration(240)}
              style={{
                alignSelf: mine ? 'flex-end' : 'flex-start',
                maxWidth: '86%',
                gap: 4,
              }}
            >
              {!mine && (
                <Row style={{ gap: 6, marginLeft: 4, marginBottom: 2 }}>
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      backgroundColor: c.pastelIndigo,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="sparkles" size={11} color={c.indigo} />
                  </View>
                  <T variant="small" style={{ fontWeight: '600' }}>
                    Asisten STUDIO 8
                  </T>
                </Row>
              )}

              <View
                style={{
                  backgroundColor: mine ? c.accent : c.surface,
                  borderRadius: radius.lg,
                  borderBottomRightRadius: mine ? 6 : radius.lg,
                  borderBottomLeftRadius: mine ? radius.lg : 6,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                  gap: 8,
                }}
              >
                {item.imageUri && (
                  <Image
                    source={{ uri: item.imageUri }}
                    style={{
                      width: '100%',
                      minWidth: 140,
                      maxWidth: 220,
                      height: 165,
                      borderRadius: radius.sm,
                      resizeMode: 'cover',
                    }}
                  />
                )}

                <T color={mine ? '#FFFFFF' : c.text} style={{ lineHeight: 22 }}>
                  {item.content}
                </T>

                {item.draft && (
                  <View style={{ gap: 8, padding: 10, borderRadius: radius.sm, backgroundColor: c.bg }}>
                    <T style={{ fontWeight: '700' }}>Draf job · belum disimpan</T>
                    <T>{item.draft.title}</T>
                    {item.draft.shoot_date && <T variant="small">Shooting: {item.draft.shoot_date} {item.draft.shoot_time ?? ''}</T>}
                    {item.draft.client && <T variant="small">Klien: {item.draft.client}</T>}
                    <Pressable accessibilityRole="button" disabled={busy} onPress={() => openDraft(item.draft!)}
                      style={{ padding: 12, borderRadius: radius.sm, backgroundColor: c.accent, alignItems: 'center' }}>
                      <T color="#FFFFFF" style={{ fontWeight: '700' }}>Tinjau formulir job</T>
                    </Pressable>
                  </View>
                )}

                <T
                  style={{
                    fontSize: 10,
                    color: mine ? '#FFFFFF' : c.muted,
                    opacity: mine ? 0.7 : 0.8,
                    alignSelf: 'flex-end',
                  }}
                >
                  {item.time}
                </T>
              </View>
            </Animated.View>
          );
        }}
        ListFooterComponent={
          <>
            {busy && (
              <View
                style={{
                  alignSelf: 'flex-start',
                  backgroundColor: c.surface,
                  borderRadius: radius.lg,
                  borderBottomLeftRadius: 6,
                  paddingHorizontal: 15,
                  paddingVertical: 11,
                  marginTop: space.xs,
                }}
              >
                <Row style={{ gap: 10 }}>
                  <ActivityIndicator color={c.accent} size="small" />
                  <T variant="small">Sedang menganalisis & menyusun jadwal...</T>
                </Row>
              </View>
            )}

            {error && (
              <View
                style={{
                  marginTop: space.sm,
                  padding: space.md,
                  borderRadius: radius.md,
                  backgroundColor: 'rgba(239, 68, 68, 0.12)',
                }}
              >
                <Row style={{ gap: 8 }}>
                  <Ionicons name="alert-circle" size={18} color={c.expense} />
                  <T color={c.expense} style={{ fontSize: 13, flex: 1 }}>
                    {error}
                  </T>
                </Row>
              </View>
            )}
          </>
        }
      />

      {/* Pratinjau Lampiran Screenshot sebelum dikirim */}
      {selectedImage && (
        <View style={{ paddingHorizontal: space.lg, paddingBottom: space.xs }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: c.surface,
              padding: 8,
              borderRadius: radius.md,
              gap: 10,
            }}
          >
            <Image
              source={{ uri: selectedImage.uri }}
              style={{ width: 42, height: 42, borderRadius: 8 }}
            />
            <View style={{ flex: 1 }}>
              <T style={{ fontWeight: '600', fontSize: 13 }}>Screenshot Chat Siap Dikirim</T>
              <T variant="small">Kirim untuk menyusun draf. Periksa sebelum simpan.</T>
            </View>
            <Pressable
              onPress={() => {
                tap();
                setSelectedImage(null);
              }}
              hitSlop={10}
              style={{ padding: 4 }}
            >
              <Ionicons name="close-circle" size={22} color={c.expense} />
            </Pressable>
          </View>
        </View>
      )}

      {/* Floating Capsule Input Bar (Aman dari Keyboard) */}
      <View
        style={{
          paddingHorizontal: space.lg,
          paddingTop: space.xs,
          paddingBottom: Math.max(insets.bottom, space.md),
          backgroundColor: c.bg,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            backgroundColor: c.surface,
            borderRadius: radius.pill,
            paddingHorizontal: 8,
            paddingVertical: 6,
            gap: 6,
          }}
        >
          {/* Tombol Pilih Gambar / Screenshot */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Lampirkan gambar"
            onPress={pickImage}
            disabled={busy}
            style={({ pressed }) => ({
              width: 38,
              height: 38,
              borderRadius: 19,
              backgroundColor: c.pastelIndigo,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Ionicons name="image" size={19} color={c.indigo} />
          </Pressable>

          {/* Input Teks Multiline */}
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Tulis pertanyaan atau tempel chat WA..."
            placeholderTextColor={c.muted}
            multiline
            maxLength={4000}
            editable={!busy}
            style={{
              flex: 1,
              maxHeight: 110,
              fontFamily: fonts.text,
              fontSize: 15,
              color: c.text,
              paddingHorizontal: 8,
              paddingTop: Platform.OS === 'ios' ? 9 : 7,
              paddingBottom: Platform.OS === 'ios' ? 9 : 7,
            }}
          />

          {/* Tombol Kirim */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kirim pesan"
            onPress={() => send(text)}
            disabled={busy || (!text.trim() && !selectedImage)}
            style={({ pressed }) => {
              const active = !busy && (text.trim().length > 0 || !!selectedImage);
              return {
                width: 38,
                height: 38,
                borderRadius: 19,
                backgroundColor: active ? c.accent : c.bg,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.8 : 1,
              };
            }}
          >
            <Ionicons
              name="arrow-up"
              size={19}
              color={!busy && (text.trim().length > 0 || !!selectedImage) ? '#FFFFFF' : c.muted}
            />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}