import { useEffect } from 'react';
import { Image, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

// Warna tetap untuk layar merek (login, loading), selalu gelap
export const brand = {
  bg: '#0A0E0E',
  sheet: '#151918',
  field: '#202523',
  border: '#343936',
  text: '#F4F5FA',
  muted: '#ACB5AF',
  indigo: '#AD3405',
  violet: '#C13B05',
  pink: '#A42D00',
  heroTop: '#252E29',
  heroBottom: '#0A0E0E',
};

const mark = require('../../assets/splash-icon.png');

export function Logo({ size = 40 }: { size?: number }) {
  return <Image source={mark} style={{ width: size, height: size }} resizeMode="contain" />;
}

export function Wordmark({ size = 40 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.2 }}>
      <View
        style={{
          width: size * 1.1,
          height: size * 1.1,
          borderRadius: size * 0.32,
          backgroundColor: brand.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Logo size={size * 1.08} />
      </View>
      <Text style={{ color: '#FFFFFF', fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: size * 0.82, letterSpacing: -1 }}>
        STUDIO 8
      </Text>
    </View>
  );
}

// Layar loading bermerek: sama dengan splash bawaan supaya perpindahannya mulus
export function BrandSplash() {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.86, { duration: 700 }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: 0.6 + pulse.value * 0.4 }));
  return (
    <View style={{ flex: 1, backgroundColor: brand.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={style}>
        <Logo size={140} />
      </Animated.View>
    </View>
  );
}
