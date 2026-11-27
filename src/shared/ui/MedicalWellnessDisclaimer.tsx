import React, { memo } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import {
  ENT_WELLNESS_DISCLAIMER_EN,
  ENT_WELLNESS_DISCLAIMER_KO,
} from '@/shared/constants/medicalDisclaimer';

interface MedicalWellnessDisclaimerProps {
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const MedicalWellnessDisclaimer = memo(function MedicalWellnessDisclaimer({
  compact = false,
  style,
}: MedicalWellnessDisclaimerProps) {
  return (
    <View
      accessible
      accessibilityLabel={`${ENT_WELLNESS_DISCLAIMER_KO} ${ENT_WELLNESS_DISCLAIMER_EN}`}
      style={[styles.card, compact ? styles.compact : null, style]}
    >
      <View style={styles.header}>
        <Feather name="info" size={16} color={theme.colors.scoreAccent} />
        <Text style={styles.kicker}>LIFESTYLE WELLNESS NOTICE</Text>
      </View>
      <Text style={styles.ko}>{ENT_WELLNESS_DISCLAIMER_KO}</Text>
      <Text style={styles.en}>{ENT_WELLNESS_DISCLAIMER_EN}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minWidth: 0,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.scoreBorder,
    backgroundColor: theme.colors.heroStart,
    gap: theme.spacing.xs,
  },
  compact: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  kicker: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.small,
    fontWeight: '600',
    letterSpacing: 1,
    includeFontPadding: false,
  },
  ko: {
    color: theme.colors.white,
    fontSize: theme.type.caption,
    lineHeight: 20,
    fontWeight: '500',
    includeFontPadding: false,
  },
  en: {
    color: theme.colors.hearingSubtle,
    fontSize: theme.type.caption,
    lineHeight: 20,
    includeFontPadding: false,
  },
});
