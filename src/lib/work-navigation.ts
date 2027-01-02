// Presentation metadata only. Actual route guards and backend authorization remain independent.
export type WorkDestination = { title: string; path: string; icon: string; aliases?: readonly string[] };
export type WorkNavGroup = { label: string; items: readonly WorkDestination[] };

export function workNavGroups(isPkl: boolean, isOwner: boolean): WorkNavGroup[] {
  if (isPkl) return [{ label: 'Ruang belajar', items: [
    { title: 'Academy', path: '/academy-live', icon: 'school-outline' },
    { title: 'Absensi PKL', path: '/absensi-pkl', icon: 'id-card-outline' },
    { title: 'Akun', path: '/akun', icon: 'settings-outline' },
  ] }];
  return [
    { label: 'Ruang kerja', items: [
      { title: 'Studio', path: '/', icon: 'home-outline', aliases: ['/asisten'] },
      { title: 'Produksi', path: '/proyek', icon: 'briefcase-outline' },
      { title: 'Klien', path: '/klien', icon: 'people-outline' },
      ...(isOwner ? [{ title: 'Booking', path: '/booking-admin', icon: 'calendar-clear-outline' }] : []),
    ] },
    { label: 'Finansial', items: [
      { title: 'Keuangan', path: '/keuangan', icon: 'wallet-outline', aliases: ['/transaksi', '/hutang', '/laporan'] },
      { title: 'Tagihan', path: '/invoice', icon: 'receipt-outline' },
    ] },
    { label: 'Manajemen', items: [
      { title: 'Tim & PKL', path: '/tim', icon: 'id-card-outline' },
      ...(isOwner ? [{ title: 'Academy', path: '/academy-mentor', icon: 'school-outline' }] : []),
      { title: 'Pengaturan', path: '/akun', icon: 'settings-outline', aliases: ['/profil', '/paket'] },
    ] },
  ];
}

export function isWorkDestinationActive(pathname: string, item: WorkDestination): boolean {
  const current = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return [item.path, ...(item.aliases ?? [])].some(path =>
    current === path || (path !== '/' && current.startsWith(path + '/')),
  );
}
