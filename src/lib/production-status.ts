// Selesai produksi berbeda dengan status pembayaran invoice.
export function isActiveProject(status: string): boolean {
  return status !== 'selesai' && status !== 'lunas';
}
export function isOverdueProject(status: string, deadline: string | null, today: string): boolean {
  return isActiveProject(status) && deadline !== null && deadline < today;
}
