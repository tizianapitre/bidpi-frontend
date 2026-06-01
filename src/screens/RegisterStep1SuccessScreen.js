import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme';

export default function RegisterStep1SuccessScreen({ navigation }) {
  const handleGoHome = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Círculos decorativos */}
      <View style={styles.decorRight} pointerEvents="none" />
      <View style={styles.decorLeft} pointerEvents="none" />

      {/* Contenido central */}
      <View style={styles.content}>
        {/* Icono de éxito con gradiente */}
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconCircle}
          >
            <MaterialIcons name="check" size={48} color="#fff" />
          </LinearGradient>
        </View>

        {/* Texto */}
        <Text style={styles.title}>¡Todo Listo!</Text>
        <Text style={styles.subtitle}>
          Su cuenta será inspeccionada. Hasta su aprobación, no podrá participar en subastas.
        </Text>

        {/* Tarjeta informativa */}
        <View style={styles.infoCard}>
          <MaterialIcons name="mail-outline" size={20} color={colors.primaryContainer} style={styles.infoIcon} />
          <Text style={styles.infoText}>
            Te notificaremos por email cuando tu cuenta sea aprobada.
          </Text>
        </View>

        {/* Botón Ir a Home */}
        <TouchableOpacity
          onPress={handleGoHome}
          activeOpacity={0.88}
          style={styles.ctaWrapper}
        >
          <LinearGradient
            colors={['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.ctaBtn}
          >
            <Text style={styles.ctaBtnText}>Ir a Home</Text>
            <MaterialIcons
              name="arrow-forward"
              size={20}
              color="#fff"
              style={{ marginLeft: spacing.sm }}
            />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Decorativos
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

  // Layout
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
  },

  // Icono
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

  // Textos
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

  // Tarjeta info
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,163,177,0.08)',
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

  // CTA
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
