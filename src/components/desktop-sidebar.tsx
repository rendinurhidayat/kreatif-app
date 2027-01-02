import { router, usePathname, type Href } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Avatar, Row, T, type IconName } from './ui';
import { NavItem, NavThemeToggle, SidebarFrame } from './navigation-ui';
import { useAuth, displayName, avatarOf } from '../lib/auth';
import { fonts, radius, useColors } from '../lib/theme';
import { isWorkDestinationActive, workNavGroups } from '../lib/work-navigation';

export function DesktopSidebar({ isPkl, isOwner }: { isPkl: boolean; isOwner: boolean }) {
  const c = useColors(), pathname = usePathname(), { session } = useAuth();
  const name = displayName(session?.user);
  const groups = workNavGroups(isPkl, isOwner);
  return <SidebarFrame footer={compact => <>
    <NavThemeToggle compact={compact} showText/>
    <Pressable accessibilityRole="button" accessibilityLabel="Buka akun" onPress={() => router.navigate('/akun')} style={({ pressed }) => ({ padding: compact ? 2 : 6, borderRadius: radius.md, backgroundColor: pressed ? c.field : 'transparent' })}>
      <Row style={{ gap: 8 }}><Avatar name={name} uri={avatarOf(session?.user)} size={40}/>{!compact && <View style={{ flex: 1, minWidth: 0 }}><T numberOfLines={1}>{name}</T><T variant="small">{isPkl ? 'Peserta PKL' : isOwner ? 'Pemilik studio' : 'Anggota studio'}</T></View>}</Row>
    </Pressable>
  </>}>
    {compact => groups.map(group => <View key={group.label} style={{ gap: 5 }}>
      {!compact && <T variant="small" color={c.muted} style={{ fontFamily: fonts.numBold, fontSize: 11, marginLeft: 12, marginBottom: 2 }}>{group.label}</T>}
      {group.items.map(item => <NavItem key={item.path} label={item.title} icon={item.icon as IconName} active={isWorkDestinationActive(pathname, item)} variant={compact ? 'rail' : 'sidebar'} onPress={() => router.navigate(item.path as Href)}/>)}
    </View>)}
  </SidebarFrame>;
}
