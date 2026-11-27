import React, { memo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { Button, IconButton } from '@/shared/ui/Controls';

interface AlertDialogProps { title: string; message: string; confirmLabel?: string; cancelLabel?: string; destructive?: boolean; onConfirm: () => void; onDismiss: () => void; }
export const AlertDialog = memo(function AlertDialog({ title, message, confirmLabel = '확인', cancelLabel, destructive, onConfirm, onDismiss }: AlertDialogProps) {
  return <Modal visible transparent animationType="fade" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={onDismiss}>
    <SafeAreaProvider><View style={styles.overlay}>
      <Pressable style={StyleSheet.absoluteFillObject} onPress={onDismiss} accessibilityLabel="알림 닫기"/>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={sharedStyles.screen}>
        <ScrollView style={sharedStyles.scroll} contentContainerStyle={styles.center} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View accessibilityViewIsModal style={styles.dialog}>
            <View style={sharedStyles.between}><Text style={[sharedStyles.sectionTitle, sharedStyles.flexText]}>{title}</Text><IconButton icon="x" label="알림 닫기" onPress={onDismiss}/></View>
            <Text style={sharedStyles.body}>{message}</Text><Button label={confirmLabel} onPress={onConfirm} destructive={destructive}/>{cancelLabel ? <Button secondary label={cancelLabel} onPress={onDismiss}/> : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View></SafeAreaProvider>
  </Modal>;
});
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: theme.colors.overlay },
  center: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  dialog: { width: '100%', maxWidth: theme.layout.homeMaxWidth, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radii.lg, padding: theme.spacing.lg, gap: theme.spacing.md },
});
