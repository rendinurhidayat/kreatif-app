import { Platform } from 'react-native';

import { supabase } from './supabase';

// Data job yang terlihat oleh klien lewat link (tanpa catatan internal, no HP, dan uang)
export type PortalJob = {
  title: string;
  client: string | null;
  job_type: string | null;
  status: string;
  shoot_date: string | null;
  shoot_until: string | null;
  shoot_time: string | null;
  deadline: string | null;
  location: string | null;
  links: string | null;
  team: string;
};

// Aktifkan (dapat token) atau matikan link klien
export async function setPortal(projectId: string, enabled: boolean): Promise<string | null> {
  const { data, error } = await supabase.rpc('set_portal', { pid: projectId, enabled });
  if (error) throw error;
  return (data as string | null) ?? null;
}

export async function loadPortal(token: string): Promise<PortalJob | null> {
  // PostgreSQL expects a UUID. Malformed links are inactive, not network errors.
  if (typeof token !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) return null;
  const { data, error } = await supabase.rpc('client_portal', { token });
  if (error) throw error;
  return (data as PortalJob | null) ?? null;
}

// Link selalu ke versi web, karena klien membukanya di browser
export function portalUrl(token: string) {
  const base =
    process.env.EXPO_PUBLIC_WEB_URL ||
    (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.origin : '');
  return `${base.replace(/\/$/, '')}/portal/${token}`;
}
