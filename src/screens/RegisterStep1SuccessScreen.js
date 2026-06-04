import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { checkRegistrationStatus } from '../services/authService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState, getPendingEmail, savePendingClienteId, saveRegistrationStep } from '../utils/storage';

const POLL_INTERVAL_MS = 10_000;

export default function RegisterStep1SuccessScreen({ navigation, route }) {
  const emailFromParams = route.params?.email ?? null;
  const [statusInfo, setStatusInfo] = useState({ type: 'polling', text: 'Verificando estado…' });
  const intervalRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      let email = emailFromParams;
      if (!email) email = await getPendingEmail();
      if (cancelled || !email) {
        setStatusInfo({ type: 'error', text: 'No se encontró el email de registro. Volvé al inicio.' });
        return;
      }
      startPolling(email, () => cancelled);
    };

    init();
    return () => {
      cancelled = true;
      clearInterval(intervalRef.current);
    };
  }, []);

  const startPolling = (email, isCancelled) => {
    const tick = async () => {
      if (isCancelled()) return;
      try {
        const data = await checkRegistrationStatus(email);
        if (isCancelled()) return;
        await handleStatus(data);
      } catch {
        if (!isCancelled()) {
          setStatusInfo({ type: 'polling', text: 'Sin conexión. Reintentando…' });
        }
      }
    };

    tick();
    intervalRef.current = setInterval(tick, POLL_INTERVAL_MS);
  };

  const handleStatus = async (data) => {
    switch (data.status) {
      case 'PENDING_APPROVAL':
        setStatusInfo({ type: 'polling', text: 'Verificando estado…' });
        break;

      case 'PENDING_PASSWORD_SETUP':
        clearInterval(intervalRef.current);
        if (data.clienteId) await savePendingClienteId(data.clienteId);
        await saveRegistrationStep('account_validated');
        navigation.navigate('AccountValidated');
        break;

      case 'ACTIVE':
        clearInterval(intervalRef.current);
        setStatusInfo({
          type: 'done',
          text: 'Tu cuenta ya está activa. Podés iniciar sesión.',
          action: () => navigation.navigate('Login'),
          actionLabel: 'Ir al login',
        });
        break;

      case 'REJECTED':
        clearInterval(intervalRef.current);
        await clearRegistrationState();
        setStatusInfo({
          type: 'rejected',
          text: data.motivoRechazo
            ? `Tu solicitud fue rechazada: ${data.motivoRechazo}`
            : 'Tu solicitud fue rechazada.',
          action: () => navigation.navigate('Login'),
          actionLabel: 'Volver al inicio',
        });
        break;

      case 'NOT_FOUND':
      default:
        clearInterval(intervalRef.current);
        setStatusInfo({
          type: 'error',
          text: 'No se encontró la solicitud. Intentá registrarte de nuevo.',
          action: () => navigation.navigate('Login'),
          actionLabel: 'Volver al inicio',
        });
    }
  };

  const isPolling = statusInfo.type === 'polling';
  const isRejected = statusInfo.type === 'rejected';

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.decorRight} pointerEvents="none" />
      <View style={styles.decorLeft} pointerEvents="none" />

      <View style={styles.content}>
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={isRejected ? ['#BA1A1A', '#E85959'] : ['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconCircle}
          >
            <MaterialIcons
              name={isRejected ? 'close' : 'schedule'}
              size={48}
              color="#fff"
            />
          </LinearGradient>
        </View>

        <Text style={styles.title}>
          {isRejected ? 'Solicitud rechazada' : '¡Todo Listo!'}
        </Text>
        <Text style={styles.subtitle}>
          {isRejected
            ? 'Tu solicitud de registro no fue aprobada.'
            : 'Tu solicitud fue enviada correctamente. Estamos revisando tu información para aprobar tu cuenta.'}
        </Text>

        {!isRejected && (
          <View style={styles.infoCard}>
            <MaterialIcons name="mail-outline" size={20} color={colors.primaryContainer} style={styles.infoIcon} />
            <Text style={styles.infoText}>
              Esta pantalla se actualizará automáticamente cuando tu cuenta sea aprobada. Recibirás un código por email.
            </Text>
          </View>
        )}

        {isRejected && statusInfo.text ? (
          <View style={styles.rejectedCard}>
            <MaterialIcons name="info-outline" size={20} color={colors.error} style={styles.infoIcon} />
            <Text style={styles.rejectedText}>{statusInfo.text}</Text>
          </View>
        ) : null}

        {isPolling ? (
          <>
            <View style={styles.pollingRow}>
              <ActivityIndicator size="small" color={colors.primaryContainer} />
              <Text style={styles.pollingText}>{statusInfo.text}</Text>
            </View>
            {/* Navega al Home sin borrar el estado pendiente.
                Al volver a abrir la app, SplashScreen retoma el flujo desde acá. */}
            <TouchableOpacity
              style={styles.backHomeBtn}
              onPress={() => navigation.getParent()?.navigate('Main')}
              activeOpacity={0.7}
            >
              <Text style={styles.backHomeBtnText}>Volver al inicio</Text>
            </TouchableOpacity>
          </>
        ) : statusInfo.action ? (
          <TouchableOpacity
            onPress={statusInfo.action}
            activeOpacity={0.88}
            style={styles.ctaWrapper}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              <Text style={styles.ctaBtnText}>{statusInfo.actionLabel}</Text>
              <MaterialIcons name="arrow-forward" size={20} color="#fff" style={{ marginLeft: spacing.sm }} />
            </LinearGradient>
          </TouchableOpacity>
        ) : null}
      </View>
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
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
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
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 40,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  subtitle: {
    fontSize: typography.fontSizeMD,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: spacing.xxxl,
    paddingHorizontal: spacing.md,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,163,177,0.08)',
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xxxl,
    width: '100%',
  },
  rejectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.errorLight,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.xxxl,
    width: '100%',
  },
  infoIcon: {
    marginRight: spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: typography.fontSizeSM,
    color: colors.primaryContainer,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 20,
  },
  rejectedText: {
    flex: 1,
    fontSize: typography.fontSizeSM,
    color: colors.error,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 20,
  },
  pollingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    opacity: 0.7,
  },
  pollingText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  backHomeBtn: {
    marginTop: spacing.xxl,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
  },
  backHomeBtnText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    textDecorationLine: 'underline',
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
