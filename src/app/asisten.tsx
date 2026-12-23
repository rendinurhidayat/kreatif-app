import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack } from 'expo-router';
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
  isScheduleSaved?: boolean;
};

export default function Asisten() {
  const c = useColors();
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

  async function pickImage() {
    tap();
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.75,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedImage({
        uri: asset.uri,
        base64: asset.base64 || '',
        mimeType: asset.mimeType || 'image/jpeg',
      });
    }
  }

  async function send(content: string) {
    const question = content.trim();
    if ((!question && !selectedImage) || busy) return;
    tap();

    const userMessageContent =
      question || 'Tolong baca screenshot chat WhatsApp ini dan masukkan ke jadwal proyek.';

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

    let data: { reply?: string; error?: string } | null = null;
    let reason: string | undefined;

    try {
      const res = await supabase.functions.invoke<{ reply?: string; error?: string }>('asisten', {
        body: {
          messages: next.map((m) => ({ role: m.role, content: m.content })),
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
      setBusy(false);
    }

    if (reason || !data?.reply) {
      setError(reason ?? 'Tidak ada jawaban.');
      setMessages(messages);
      setText(question);
      return;
    }

    const cleanText = data.reply.replace(/\*\*/g, '').trim();
    const isSaved =
      cleanText.includes('✓ Berhasil!') || cleanText.includes('otomatis tersimpan');

    const botMsg: Msg = {
      id: `${Date.now()}-a`,
      role: 'assistant',
      content: cleanText,
      time: getNowTime(),
      isScheduleSaved: isSaved,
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
            Auto-schedule chat WA, cek proyek & laporan kas
          </T>
        </View>
        {messages.length > 0 && (
          <RoundButton
            icon="refresh"
            label="Baru"
            onPress={() => {
              tap();
              setMessages([]);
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
                    onPress={item.action}
                    style={({ pressed }) => ({
                      width: '48.2%',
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
                      width: 220,
                      height: 165,
                      borderRadius: radius.sm,
                      resizeMode: 'cover',
                    }}
                  />
                )}

                <T color={mine ? '#FFFFFF' : c.text} style={{ lineHeight: 22 }}>
                  {item.content}
                </T>

                {/* Badge Konfirmasi Sukses Simpan Proyek */}
                {item.isScheduleSaved && (
                  <View
                    style={{
                      backgroundColor: 'rgba(16, 185, 129, 0.14)',
                      borderRadius: radius.sm,
                      paddingHorizontal: 10,
                      paddingVertical: 7,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                    <T
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: '#10B981',
                        flex: 1,
                      }}
                    >
                      Tersimpan Otomatis ke Jadwal Proyek
                    </T>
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
              <T variant="small">Ketuk tombol kirim untuk auto-schedule</T>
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