import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Platform, type ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { tap } from '../lib/haptic';
import { fonts, useColors } from '../lib/theme';
import type { IconName } from './ui';

// Ikon tab: yang aktif berada di dalam kapsul berwarna lembut, seperti tombol di Beranda
function TabIcon({ name, focused, color }: { name: IconName; focused: boolean; color: ColorValue }) {
  const on = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    on.value = withTiming(focused ? 1 : 0, { duration: 220 });
  }, [focused, on]);

  const pill = useAnimatedStyle(() => ({
    opacity: on.value,
    transform: [{ scaleX: 0.6 + on.value * 0.4 }],
  }));
  const bounce = useSharedValue(1);
  useEffect(() => {
    if (focused) {
      bounce.value = 0.85;
      bounce.value = withSpring(1, { damping: 9, stiffness: 260 });
    }
  }, [focused, bounce]);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: bounce.value }] }));

  return (
    <Animated.View style={{ width: 48, height: 30, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[{ position: 'absolute', width: 48, height: 30, borderRadius: 12, backgroundColor: '#FF6A2C' }, pill]}
      />
      <Animated.View style={iconStyle}>
        <Ionicons
          name={focused ? (name.replace('-outline', '') as IconName) : name}
          size={21}
          color={focused ? '#101614' : color as string}
        />
      </Animated.View>
    </Animated.View>
  );
}

export const tabIcon =
  (name: IconName) =>
  function RenderTabIcon({ color, focused }: { color: ColorValue; focused: boolean }) { return (
    <TabIcon name={name} focused={focused} color={color} />
  ); };

// Gaya tab bar yang serasi dengan Beranda. Pakai: <Tabs screenOptions={useTabBarOptions()} ...>
export function useTabBarOptions() {
  const c = useColors();
  return {
    headerShown: false,
    tabBarActiveTintColor: '#FF8B56',
    tabBarInactiveTintColor: c.tabInactive,
    tabBarStyle: {
      backgroundColor: c.tabBar,
      borderTopWidth: 0.5,
      borderTopColor: c.border,
      paddingTop: 8,
      ...(Platform.OS === 'web' ? { height: 72 } : {}),
    },
    tabBarItemStyle: { gap: 2 },
    tabBarLabelStyle: { fontSize: 10.5, fontWeight: '700' as const, fontFamily: fonts.text, marginTop: 2 },
  };
}

export const tabListeners = { tabPress: () => tap() };
