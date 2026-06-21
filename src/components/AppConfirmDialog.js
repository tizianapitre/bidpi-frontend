import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { colors, radii, shadows, spacing, typography } from '../theme';

const TONE_STYLES = {
  danger: {
    icon: 'delete-outline',
    iconColor: colors.error,
    iconBg: colors.errorLight,
    confirmBg: colors.error,
    confirmText: colors.white,
  },
  primary: {
    icon: 'info-outline',
    iconColor: colors.primaryContainer,
    iconBg: 'rgba(15,163,177,0.1)',
    confirmBg: colors.primaryContainer,
    confirmText: colors.white,
  },
  success: {
    icon: 'check-circle',
    iconColor: '#267200',
    iconBg: 'rgba(153,246,112,0.24)',
    confirmBg: colors.primaryContainer,
    confirmText: colors.white,
  },
  warning: {
    icon: 'warning-amber',
    iconColor: '#B45309',
    iconBg: '#FEF3C7',
    confirmBg: '#B45309',
    confirmText: colors.white,
  },
};

export default function AppConfirmDialog({
  visible,
  title,
  message,
  iconName,
  tone = 'primary',
  cancelLabel = 'Cancelar',
  confirmLabel = 'Confirmar',
  loading = false,
  showCancel = true,
  stackActions = false,
  onCancel,
  onConfirm,
}) {
  const toneStyles = TONE_STYLES[tone] ?? TONE_STYLES.primary;
  const handleCancel = showCancel && !loading ? onCancel : undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel ?? (() => {})}
    >
      <View style={styles.overlay}>
        {!!handleCancel && (
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCancel} />
        )}
        <View style={styles.dialog}>
          <View style={[styles.iconCircle, { backgroundColor: toneStyles.iconBg }]}>
            <MaterialIcons
              name={iconName ?? toneStyles.icon}
              size={30}
              color={toneStyles.iconColor}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          {!!message && <Text style={styles.message}>{message}</Text>}

          <View style={[styles.actions, stackActions && styles.actionsStacked]}>
            {showCancel && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, stackActions && styles.stackedButton]}
                onPress={onCancel}
                activeOpacity={0.78}
                disabled={loading}
              >
                <Text style={styles.cancelText}>{cancelLabel}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                { backgroundColor: toneStyles.confirmBg },
                stackActions && styles.stackedButton,
              ]}
              onPress={onConfirm}
              activeOpacity={0.82}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={toneStyles.confirmText} />
              ) : (
                <Text style={[styles.confirmText, { color: toneStyles.confirmText }]}>
                  {confirmLabel}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    backgroundColor: 'rgba(25,28,29,0.42)',
  },
  dialog: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
    ...shadows.lg,
  },
  iconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightExtraBold,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: spacing.md,
  },
  actionsStacked: {
    flexDirection: 'column',
  },
  button: {
    flex: 1,
    minHeight: 50,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  stackedButton: {
    flex: 0,
    width: '100%',
  },
  cancelButton: {
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    textAlign: 'center',
  },
  confirmText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    textAlign: 'center',
  },
});
