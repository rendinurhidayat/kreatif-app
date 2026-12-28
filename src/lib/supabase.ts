import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { ACADEMY_PREVIEW_ONLY, ACADEMY_STAGING } from './academy-preview-mode';

const url = ACADEMY_PREVIEW_ONLY ? 'https://academy-preview.invalid' : (ACADEMY_STAGING ? process.env.EXPO_PUBLIC_ACADEMY_STAGING_URL : process.env.EXPO_PUBLIC_SUPABASE_URL);
const key = ACADEMY_PREVIEW_ONLY ? 'preview-only-no-network' : (ACADEMY_STAGING ? process.env.EXPO_PUBLIC_ACADEMY_STAGING_KEY : process.env.EXPO_PUBLIC_SUPABASE_KEY);

if (!url || !key) {
  throw new Error(ACADEMY_STAGING?'Konfigurasi Supabase staging belum diisi. Tidak menggunakan database production.':'EXPO_PUBLIC_SUPABASE_URL dan EXPO_PUBLIC_SUPABASE_KEY belum diisi di file .env');
}

export const supabase = createClient(url, key, {
  ...(ACADEMY_PREVIEW_ONLY ? { global: { fetch: async () => { throw new Error('Preview Academy tidak terhubung ke database.'); } } } : {}),
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: !ACADEMY_PREVIEW_ONLY,
    persistSession: !ACADEMY_PREVIEW_ONLY,
    // Login Google memakai PKCE; di web hasil login dibaca langsung dari alamat halaman
    flowType: 'pkce',
    detectSessionInUrl: !ACADEMY_PREVIEW_ONLY && Platform.OS === 'web',
  },
});

// Refresh token hanya saat app sedang dibuka
if (!ACADEMY_PREVIEW_ONLY) AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
