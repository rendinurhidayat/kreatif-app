import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';

import { tap } from '../lib/haptic';
import { monthName, rupiah } from '../lib/keuangan';
import { fonts, radius, space } from '../lib/theme';
import { Money } from './ui';

// Kartu utama Beranda: laba bulan ini dengan garis tren 6 bulan, sama di mode terang dan gelap
export function HeroCard({
  month,
  profit,
  lastProfit,
  income,
  expense,
  unpaid,
  trend,
  onPress,
  compact = false,
}: {
  month: string;
  profit: number;
  lastProfit: number;
  income: number;
  expense: number;
  unpaid: number;
  trend: number[];
  onPress: () => void;
  compact?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const change = lastProfit !== 0 ? Math.round(((profit - lastProfit) / Math.abs(lastProfit)) * 100) : null;
  const up = change !== null && change >= 0;

  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.985 : 1 }] })}
    >
      <LinearGradient
        colors={['#171D1B', '#1B2922', '#22372C']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: radius.lg + 6, overflow: 'hidden' }}
      >
        {/* Cahaya lembut di pojok */}
        <View
          style={{
            position: 'absolute',
            width: 220,
            height: 220,
            borderRadius: 110,
            right: -70,
            top: -90,
            backgroundColor: 'rgba(255,255,255,0.12)',
          }}
        />
        <View style={{ padding: compact ? 15 : space.lg + 2, gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: 'rgba(255,255,255,0.75)', fontFamily: fonts.text, fontSize: 13, flexShrink: 1 }}>
              Laba bisnis · {monthName(month)}
            </Text>
            {change !== null && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  borderRadius: radius.pill,
                  paddingHorizontal: 9,
                  paddingVertical: 4,
                }}
              >
                <Ionicons name={up ? 'trending-up' : 'trending-down'} size={14} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 12 }}>
                  {up ? '+' : ''}
                  {change}%
                </Text>
              </View>
            )}
          </View>
          <Money value={profit} size={34} color={profit < 0 ? '#FF8187' : '#63E6BE'} />
          <Text style={{ color: 'rgba(255,255,255,0.65)', fontFamily: fonts.text, fontSize: 12.5 }}>
            {change === null ? 'Tren 6 bulan terakhir' : `Bulan lalu ${rupiah(lastProfit)}`}
          </Text>

          <View
            style={{ height: compact ? 32 : 56, marginTop: 4 }}
            onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
          >
            {width > 0 && <Sparkline values={trend} width={width} height={compact ? 32 : 56} />}
          </View>

          <View
            style={{
              flexDirection: 'row',
              marginTop: space.sm,
              backgroundColor: 'rgba(255,255,255,0.12)',
              borderRadius: radius.md,
              paddingVertical: space.md,
            }}
          >
            <Mini icon="arrow-down" label="Masuk" value={income} />
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
            <Mini icon="arrow-up" label="Keluar" value={expense} />
            <View style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.18)' }} />
            <Mini icon="time-outline" label="Belum dibayar" value={unpaid} />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

// 1.250.000 -> 1,3jt supaya muat di kolom kecil
function short(n: number) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(1).replace('.', ',')}M`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(1).replace('.', ',')}jt`;
  if (a >= 1e3) return `${Math.round(n / 1e3)}rb`;
  return rupiah(n);
}

function Mini({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: number }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Ionicons name={icon} size={12} color="rgba(255,255,255,0.7)" />
        <Text style={{ color: 'rgba(255,255,255,0.7)', fontFamily: fonts.text, fontSize: 11 }}>{label}</Text>
      </View>
      <Text style={{ color: '#FFFFFF', fontFamily: fonts.numBold, fontSize: 15 }}>{short(value)}</Text>
    </View>
  );
}

function Sparkline({ values, width, height }: { values: number[]; width: number; height: number }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 4;
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * width,
    pad + (1 - (v - min) / span) * (height - pad * 2),
  ]);
  // Garis halus (kurva) lewat setiap titik
  let line = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    line += ` C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  const area = `${line} L ${width} ${height} L 0 ${height} Z`;
  const [lx, ly] = pts[pts.length - 1];
  return (
    <Svg width={width} height={height}>
      <Defs>
        <SvgGradient id="heroFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#63E6BE" stopOpacity={0.30} />
          <Stop offset="1" stopColor="#63E6BE" stopOpacity={0} />
        </SvgGradient>
      </Defs>
      <Path d={area} fill="url(#heroFill)" />
      <Path d={line} stroke="#63E6BE" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      <Path d={`M ${lx} ${ly} m -4 0 a 4 4 0 1 0 8 0 a 4 4 0 1 0 -8 0`} fill="#63E6BE" />
    </Svg>
  );
}
