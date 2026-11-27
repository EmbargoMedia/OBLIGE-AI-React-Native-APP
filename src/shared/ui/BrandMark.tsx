import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';

interface BrandMarkProps { width?: number; }

export const BrandMark = memo(function BrandMark({ width = theme.layout.logoWidth }: BrandMarkProps) {
  // const imageWidth = Math.max(1, width);
  // return <Image
  //   source={require('@/assets/oblige-logo.png')}
  //   style={[styles.logo, { width: imageWidth, height: imageWidth / theme.layout.logoAspect }]}
  //   contentFit="contain"
  //   transition={200}
  //   accessibilityLabel="오블리주 OBLIGE"
  //   accessible
  // />;
  return null;
});

const styles = StyleSheet.create({
  logo: { alignSelf: 'center', flexShrink: 0 },
});
