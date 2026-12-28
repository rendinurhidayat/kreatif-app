export const agents = [
  { id: 'project', name: 'Project', description: 'Deadline dan job aktif', ready: true },
  { id: 'finance', name: 'Finance', description: 'Invoice terhubung ke job tim', ready: true },
  { id: 'operations', name: 'Operations', description: 'Tugas produksi terlambat', ready: true },
  { id: 'client', name: 'Client', description: 'CRM dan follow-up', ready: false },
  { id: 'creative', name: 'Creative', description: 'Brief dan konsep', ready: false },
  { id: 'marketing', name: 'Marketing', description: 'Konten dan kampanye', ready: false },
  { id: 'asset', name: 'Asset', description: 'Aset dan arsip', ready: false },
  { id: 'analytics', name: 'Analytics', description: 'Performa studio', ready: false },
  { id: 'quality', name: 'Quality', description: 'Pemeriksaan deliverable', ready: false },
] as const;
export type Metrics = { date_wib: string; active_projects: number; overdue_projects: number; upcoming_projects: number; overdue_tasks: number; overdue_invoices: number };
export type Run = { id: string; created_at: string; metrics: Metrics };
export const actions = {
  review_deadlines: { title: 'Tinjau deadline produksi', route: '/proyek', description: 'Buka Produksi untuk meninjau job terlambat atau mendekati deadline.' },
  review_invoices: { title: 'Tinjau invoice jatuh tempo', route: '/invoice', description: 'Periksa tagihan terkait job tim. Tidak ada pembayaran atau pesan otomatis.' },
  review_tasks: { title: 'Tinjau tugas terlambat', route: '/proyek', description: 'Periksa tugas dan koordinasikan kembali jadwal produksi secara manual.' },
} as const;
export type Approval = { id: string; run_id: string; agent: string; action: keyof typeof actions; status: 'pending'|'approved'|'rejected'|'expired'; created_at: string; expires_at: string; decided_at: string|null; metrics: Metrics };
export type Dashboard = { runs: Run[]; approvals: Approval[] };
export const labels: Record<Approval['status'], string> = {pending:'Menunggu',approved:'Disetujui',rejected:'Ditolak',expired:'Kedaluwarsa'};
export function briefing(m: Metrics) {
  const findings = [
    m.overdue_projects ? `${m.overdue_projects} job terlambat.` : '',
    m.upcoming_projects ? `${m.upcoming_projects} job dengan deadline dalam 7 hari (termasuk hari ini).` : '',
    m.overdue_tasks ? `${m.overdue_tasks} tugas terlambat.` : '',
    m.overdue_invoices ? `${m.overdue_invoices} invoice terkirim terkait job tim melewati jatuh tempo.` : '',
  ].filter(Boolean);
  return findings.length ? findings.join(' ') : 'Tidak ada temuan pada indikator yang diperiksa.';
}
