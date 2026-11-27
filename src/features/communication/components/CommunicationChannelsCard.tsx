import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { communicationChannels } from '@/features/communication/constants/communication';
import { useCommunicationChannels } from '@/features/communication/hooks/useCommunicationChannels';

interface CommunicationChannelsCardProps {
  title?: string;
  subtitle?: string;
  inquiryContext?: string;
}

export const CommunicationChannelsCard = memo(function CommunicationChannelsCard({
  title = '공식 채널 · 글로벌 상담',
  subtitle = '카카오톡·네이버 브랜드 허브·WhatsApp·WeChat으로 안전하게 연결합니다. 앱 미설치 시 대체 안내를 제공합니다.',
  inquiryContext,
}: CommunicationChannelsCardProps) {
  const { busy, activeChannel, openChannel } = useCommunicationChannels(inquiryContext);

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={styles.kicker}>GLOBAL COMMUNICATION CHANNELS</Text>
        <Text style={sharedStyles.sectionTitle}>{title}</Text>
        <Text style={sharedStyles.subtle}>{subtitle}</Text>
      </View>

      {communicationChannels.map((channel, index) => {
        const isCurrent = activeChannel === channel.id;
        return (
          <View key={channel.id}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${channel.title} 열기`}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              onPress={() => void openChannel(channel.id)}
              style={({ pressed }) => [
                styles.row,
                pressed ? sharedStyles.pressed : null,
                busy && !isCurrent ? styles.disabled : null,
              ]}
            >
              <View style={styles.icon}>
                {channel.letter ? (
                  <Text style={styles.letter}>{channel.letter}</Text>
                ) : (
                  <FontAwesome name={channel.icon} size={20} color={theme.colors.scoreAccent} />
                )}
              </View>
              <View style={sharedStyles.flexText}>
                <View style={styles.titleRow}>
                  <Text style={[sharedStyles.sectionTitle, styles.titleText]}>{channel.title}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{channel.badge}</Text>
                  </View>
                </View>
                <Text style={sharedStyles.subtle}>{channel.subtitle}</Text>
              </View>
              {isCurrent ? (
                <ActivityIndicator size="small" color={theme.colors.scoreAccent} />
              ) : (
                <Feather name="chevron-right" size={20} color={theme.colors.scoreAccent} />
              )}
            </Pressable>
          </View>
        );
      })}
    </View>
  );
});

const styles = StyleSheet.create({
  panel: {
    borderRadius: theme.radii.md,
    backgroundColor: theme.colors.scoreSurface,
    borderWidth: 1,
    borderColor: theme.colors.scoreBorder,
    overflow: 'hidden',
  },
  header: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
    gap: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.scoreBorder,
  },
  kicker: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.small,
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  row: {
    minHeight: theme.layout.controlHeight + theme.spacing.sm,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.cardInset,
  },
  icon: {
    width: theme.layout.controlHeight,
    height: theme.layout.controlHeight,
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.expertBadge,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  letter: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.mediaTitle,
    fontWeight: '700',
    includeFontPadding: false,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  titleText: {
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.expertBadge,
    borderWidth: 1,
    borderColor: theme.colors.expertBorder,
  },
  badgeText: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.small,
    fontWeight: '600',
    includeFontPadding: false,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.scoreBorder,
    marginHorizontal: theme.spacing.md,
  },
  disabled: {
    opacity: 0.55,
  },
});
