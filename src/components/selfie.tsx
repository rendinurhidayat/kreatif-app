import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import { selfieUrl } from '../lib/absenfoto';
import { useColors } from '../lib/theme';

// Foto selfie absen. Alamatnya dibuat sementara karena foto disimpan privat.
export function SelfieThumb({ path, size = 56 }: { path: string; size?: number }) {
  const c = useColors();
  const [uri, setUri] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    selfieUrl(path).then((u) => alive && setUri(u));
    return () => {
      alive = false;
    };
  }, [path]);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        overflow: 'hidden',
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <Ionicons name="image-outline" size={size * 0.4} color={c.muted} />
      )}
    </View>
  );
}
