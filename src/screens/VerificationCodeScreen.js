import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { validateCode } from '../services/authService';
import { colors, spacing, typography } from '../theme';
import { getPendingEmail, savePendingCode, saveRegistrationStep } from '../utils/storage';

export default function VerificationCodeScreen({ navigation }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);

  const handleContinue = async () => {
    if (code.length !== 6) {
      setError('El código debe tener exactamente 6 dígitos.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const email = await getPendingEmail();
      await validateCode(email, code);
      await savePendingCode(code);
      await saveRegistrationStep('create_password');
      navigation.navigate('PasswordCreation', { codigo: code });
    } catch (err) {
      const status = err?.status ?? err?.response?.status;
      if (status === 409) {
        setError(err?.message ?? 'El código ya fue utilizado o superaste los intentos máximos.');
      } else {
        setError('El código es incorrecto. Revisá el mail y volvé a intentarlo.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.decorRight} pointerEvents="none" />
      <View style={styles.decorLeft} pointerEvents="none" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Icono */}
          <View style={styles.iconWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconCircle}
            >
              <MaterialIcons name="lock-open" size={36} color="#fff" />
            </LinearGradient>
          </View>

          <Text style={styles.title}>Ingresá tu código</Text>
          <Text style={styles.subtitle}>
            Ingresá el código que recibiste al mail para activar tu cuenta.
          </Text>

          {/* Input oculto + cajas visuales */}
          <TouchableOpacity
            style={styles.boxesWrapper}
            onPress={() => inputRef.current?.focus()}
            activeOpacity={1}
          >
            <TextInput
              ref={inputRef}
              style={styles.hiddenInput}
              value={code}
              onChangeText={(t) => {
                setError('');
                setCode(t.replace(/\D/g, '').slice(0, 6));
              }}
              keyboardType="numeric"
              maxLength={6}
              autoFocus
              caretHidden
              selectionColor="transparent"
              textContentType="oneTimeCode"
            />
            <View style={styles.boxesRow}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <View
                  key={i}
                  style={[
                    styles.box,
                    code.length === i && styles.boxActive,
                    code[i] !== undefined && styles.boxFilled,
                    !!error && styles.boxError,
                  ]}
                >
                  <Text style={styles.boxText}>{code[i] ?? ''}</Text>
                </View>
              ))}
            </View>
          </TouchableOpacity>

          {!!error && (
            <View style={styles.errorRow}>
              <MaterialIcons name="error-outline" size={15} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* CTA */}
          <TouchableOpacity
            onPress={handleContinue}
            activeOpacity={0.88}
            disabled={loading}
            style={[styles.ctaWrapper, loading && { opacity: 0.7 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.ctaBtnText}>Continuar</Text>
                  <MaterialIcons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: spacing.sm }} />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  decorRight: {
    position: 'absolute',
    top: 80,
    right: -80,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: 'rgba(15,163,177,0.05)',
    zIndex: 0,
  },
  decorLeft: {
    position: 'absolute',
    bottom: 40,
    left: -80,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(153,246,112,0.10)',
    zIndex: 0,
  },
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
    color: colors.primary,
  },
  headerSpacer: { width: 40 },

  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.huge,
  },

  iconWrapper: {
    marginBottom: spacing.xxxl,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 8,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: 28,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  subtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: spacing.xxxl,
    paddingHorizontal: spacing.md,
  },

  // Cajas de código
  boxesWrapper: {
    marginBottom: spacing.xl,
    position: 'relative',
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: '100%',
    height: '100%',
    zIndex: 2,
  },
  boxesRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  box: {
    width: 48,
    height: 58,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxActive: {
    borderColor: colors.primaryContainer,
    backgroundColor: 'rgba(15,163,177,0.05)',
  },
  boxFilled: {
    borderColor: colors.primaryContainer,
    backgroundColor: '#fff',
  },
  boxError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  boxText: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    letterSpacing: 0,
  },

  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xl,
  },
  errorText: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    fontWeight: typography.fontWeightMedium,
    flexShrink: 1,
  },

  ctaWrapper: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
  ctaBtn: {
    height: 56,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
  },
});
