import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { Button, IconButton } from '@/shared/ui/Controls';
import { useHearingShareConsent } from '@/features/hearing/hooks/useHearingShareConsent';
import {
  wellnessSharePlatforms,
  type WellnessReportSharePlatform,
} from '@/features/communication/constants/communication';

interface WellnessReportShareSheetProps {
  visible: boolean;
  busy: boolean;
  onClose: () => void;
  onShare: (platform: WellnessReportSharePlatform) => void;
}

export const WellnessReportShareSheet = memo(function WellnessReportShareSheet({
  visible,
  busy,
  onClose,
  onShare,
}: WellnessReportShareSheetProps) {
  const consent = useHearingShareConsent(visible);
  const directPlatforms = wellnessSharePlatforms.filter(item => item.value !== 'copy');

  return (
    <ScreenModal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}
      onRequestClose={onClose}
    >
      <SafeAreaView edges={['top', 'bottom']} style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={sharedStyles.between}>
            <Text style={sharedStyles.sectionTitle}>행복건강 리포트 공유</Text>
            <IconButton icon="x" label="리포트 공유 닫기" onPress={onClose} disabled={busy} />
          </View>

          <Text style={sharedStyles.body}>
            청력·인지 응답 점수와 7일 활동 요약만 포함하며 이름·이메일·생년월일은 제외합니다.
          </Text>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: consent.accepted, disabled: busy }}
            accessibilityLabel="웰니스 리포트 외부 공유 동의"
            disabled={busy}
            onPress={consent.toggle}
            style={({ pressed }) => [styles.consentRow, pressed ? sharedStyles.pressed : null]}
          >
            <Feather
              name={consent.accepted ? 'check-square' : 'square'}
              size={22}
              color={consent.accepted ? theme.colors.scoreAccent : theme.colors.subtle}
            />
            <Text style={[sharedStyles.subtle, sharedStyles.flexText]}>
              건강 활동 요약 리포트를 선택한 외부 메신저로 전달하거나 복사하는 데 동의합니다.
            </Text>
          </Pressable>

          <Text style={sharedStyles.subtle}>
            카카오톡·네이버·WhatsApp(wa.me)·WeChat 실행 전 앱 설치 여부를 안전하게 확인하며, 미설치 시 복사·대체 안내로 연결합니다.
          </Text>

          <FlatList
            style={styles.list}
            data={directPlatforms}
            numColumns={2}
            keyExtractor={item => item.value}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.row}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.label}로 웰니스 리포트 공유`}
                accessibilityState={{ disabled: !consent.accepted || busy }}
                disabled={!consent.accepted || busy}
                onPress={() => onShare(item.value)}
                style={({ pressed }) => [
                  styles.item,
                  pressed ? sharedStyles.pressed : null,
                  !consent.accepted || busy ? styles.disabled : null,
                ]}
              >
                <View style={styles.mark}>
                  {item.letter ? (
                    <Text style={styles.letter}>{item.letter}</Text>
                  ) : (
                    <FontAwesome
                      name={item.icon === 'copy' ? 'copy' : item.icon}
                      size={24}
                      color={theme.colors.scoreAccent}
                    />
                  )}
                </View>
                <Text style={styles.label}>{item.label}</Text>
              </Pressable>
            )}
          />

          <Button
            secondary
            label="식별 정보 없는 리포트 복사"
            icon="copy"
            disabled={!consent.accepted || busy}
            onPress={() => onShare('copy')}
          />
          <Button secondary label="닫기" disabled={busy} onPress={onClose} />
        </View>
      </SafeAreaView>
    </ScreenModal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: theme.colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: theme.layout.homeMaxWidth,
    maxHeight: '90%',
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.scoreBorder,
    backgroundColor: theme.colors.scoreSurface,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  consentRow: {
    minHeight: theme.layout.controlHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  list: {
    flexGrow: 0,
  },
  grid: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  row: {
    gap: theme.spacing.sm,
  },
  item: {
    flex: 1,
    minHeight: theme.layout.controlHeight + theme.spacing.xl,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.panelStart,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  mark: {
    height: theme.spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.title,
    fontWeight: '700',
    includeFontPadding: false,
  },
  label: {
    color: theme.colors.text,
    fontSize: theme.type.caption,
    fontWeight: '600',
    includeFontPadding: false,
  },
  disabled: {
    opacity: 0.45,
  },
});
