import React, { memo, useState, useEffect } from 'react';
import { Platform, StyleSheet, Text, View, Image as RNImage } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
}

export const Avatar = memo(function Avatar({ uri, name = '회원', size = 48 }: AvatarProps) {
  const dimension = Math.max(1, size);
  const [expoFailed, setExpoFailed] = useState(false);
  const [nativeFailed, setNativeFailed] = useState(false);

  useEffect(() => {
    setExpoFailed(false);
    setNativeFailed(false);
  }, [uri]);

  const cleanUri = typeof uri === 'string' && uri.trim().length > 0 ? uri.trim() : null;

  return (
    <View
      style={[
        styles.avatar,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        },
      ]}
    >
      {cleanUri && !expoFailed ? (
        <Image
          key={cleanUri}
          source={
            Platform.OS === 'web'
              ? { uri: cleanUri }
              : {
                  uri: cleanUri,
                  headers: {
                    Accept: 'image/webp,image/apng,image/*,*/*;q=0.8',
                  },
                }
          }
          style={{
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
          }}
          contentFit="cover"
          transition={0}
          cachePolicy="disk"
          onError={() => setExpoFailed(true)}
          accessibilityLabel={`${name} 프로필 사진`}
        />
      ) : cleanUri && !nativeFailed ? (
        <RNImage
          key={`rn-${cleanUri}`}
          source={{ uri: cleanUri }}
          style={{
            width: dimension,
            height: dimension,
            borderRadius: dimension / 2,
          }}
          resizeMode="cover"
          onError={() => setNativeFailed(true)}
          accessibilityLabel={`${name} 프로필 사진`}
        />
      ) : (
        <Text
          style={[
            styles.initial,
            { fontSize: Math.max(16, dimension * 0.32) },
          ]}
        >
          {name.trim().slice(0, 1) || 'O'}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  avatar: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.gold,
    overflow: 'hidden',
  },
  initial: {
    color: theme.colors.gold,
    fontWeight: '600',
  },
});
