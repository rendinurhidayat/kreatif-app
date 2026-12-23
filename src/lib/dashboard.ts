import { isActiveProject, isOverdueProject } from './production-status';
import { getBusiness, totals, type Invoice } from './invoice';
import { lastDay, shiftMonth, today, TRANSFER, type Transaction } from './keuangan';
import { addDays, getMyTeam, shootDays, type Project } from './proyek';
import { supabase } from './supabase';

export type MonthSum = { month: string; masuk: number; keluar: number };

// Ringkasan untuk Beranda: 6 bulan buku Bisnis, invoice, proyek
export async function loadDashboard() {
  const thisMonth = today().slice(0, 7);
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(thisMonth, i - 5));
  const from = `${months[0]}-01`;

  const team = await getMyTeam().catch(() => null);
  const [tx, recent, inv, proj, biz] = await Promise.all([
    supabase
      .from('transactions')
      .select('type, amount, category, date')
      .eq('book', 'bisnis')
      .neq('category', TRANSFER)
      .gte('date', from)
      .lte('date', lastDay(thisMonth)),
    supabase
      .from('transactions')
      .select('*, projects(title)')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('invoices').select('*').neq('status', 'lunas'),
    team
      ? supabase.from('projects').select('*').eq('team_id', team.id)
      : Promise.resolve({ data: [] as Project[], error: null }),
    getBusiness(),
  ]);
  for (const r of [tx, recent, inv, proj]) if (r.error) throw r.error;

  const rows = tx.data ?? [];
  const perMonth: MonthSum[] = months.map((m) => {
    const inMonth = rows.filter((r) => r.date.startsWith(m));
    return {
      month: m,
      masuk: inMonth.filter((r) => r.type === 'masuk').reduce((s, r) => s + r.amount, 0),
      keluar: inMonth.filter((r) => r.type === 'keluar').reduce((s, r) => s + r.amount, 0),
    };
  });

  const byCategory = new Map<string, number>();
  for (const r of rows.filter((r) => r.type === 'keluar')) {
    byCategory.set(r.category, (byCategory.get(r.category) ?? 0) + r.amount);
  }
  const sorted = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  // Empat kategori terbesar, sisanya digabung
  const expenses = sorted.slice(0, 4).map(([label, value]) => ({ label, value }));
  const rest = sorted.slice(4).reduce((s, [, v]) => s + v, 0);
  if (rest > 0) expenses.push({ label: 'Lainnya', value: rest });

  const invoices = (inv.data ?? []) as Invoice[];
  const allProjects = (proj.data ?? []) as Project[];
  const projects = allProjects.filter(p => isActiveProject(p.status));
  const now = today();
  const weekEnd = addDays(now, 7);
  // Shooting beberapa hari tetap tampil selama masih berlangsung
  const upcoming = projects
    .flatMap((p) => [
      p.shoot_date
        ? { date: p.shoot_date, until: addDays(p.shoot_date, shootDays(p) - 1), label: 'Shooting', project: p }
        : null,
      p.deadline ? { date: p.deadline, until: p.deadline, label: 'Deadline', project: p } : null,
    ])
    .filter((a): a is { date: string; until: string; label: string; project: Project } => a !== null && a.until >= now)
    .sort((a, b) => a.date.localeCompare(b.date));
  const agenda = upcoming.slice(0, 3);
  const thisWeek = upcoming.filter((a) => a.date <= weekEnd).length;

  // Perlu diingatkan lewat WhatsApp: shooting hari ini/besok dan invoice yang jatuh tempo 3 hari lagi atau lewat
  const tomorrow = addDays(now, 1);
  const followUps = [
    ...projects
      .filter((p) => p.client_phone && p.shoot_date && p.shoot_date >= now && p.shoot_date <= tomorrow)
      .map((p) => ({ kind: 'shooting' as const, key: `p-${p.id}`, project: p, invoice: null, phone: p.client_phone })),
    ...invoices
      .filter((i) => i.due_date && i.due_date <= addDays(now, 3) && totals(i).due > 0)
      .map((i) => ({
        kind: 'invoice' as const,
        key: `i-${i.id}`,
        project: null,
        invoice: i,
        phone: allProjects.find((p) => p.id === i.project_id)?.client_phone ?? null,
      })),
  ];

  const current = perMonth[perMonth.length - 1];
  const previous = perMonth[perMonth.length - 2];
  return {
    team,
    perMonth,
    expenses,
    expenseTotal: sorted.reduce((s, [, v]) => s + v, 0),
    income: current.masuk,
    expense: current.keluar,
    profit: current.masuk - current.keluar,
    lastProfit: previous.masuk - previous.keluar,
    thisWeek,
    unpaid: invoices.reduce((s, i) => s + totals(i).due, 0),
    unpaidCount: invoices.filter(i => totals(i).due > 0).length,
    activeProjects: projects.length,
    overdue: projects.filter(p => isOverdueProject(p.status, p.deadline, now)).length,
    recent: (recent.data ?? []) as Transaction[],
    agenda,
    followUps,
    paymentInfo: biz.payment_info,
  };
}

export type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;
