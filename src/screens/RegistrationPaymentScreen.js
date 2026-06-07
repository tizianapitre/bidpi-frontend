import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const PAYMENT_OPTIONS = [
  {
    icon: 'credit-card',
    title: 'Tarjeta de crédito',
    description: 'Visa, Mastercard, Amex',
    screen: 'AddCreditCard',
  },
  {
    icon: 'account-balance',
    title: 'Cuenta bancaria',
    description: 'Vinculá tu CBU',
    screen: 'AddBankAccount',
  },
  {
    icon: 'receipt',
    title: 'Cheque certificado',
    description: 'Saca foto o subi una imagen',
    screen: 'AddCertifiedCheck',
  },
];

export default function RegistrationPaymentScreen({ navigation }) {
  const handleSelectMethod = (screen) => {
    navigation.navigate(screen, { fromRegistration: true });
  };

  const handleSkip = async () => {
    await clearRegistrationState();
    navigation.getParent()?.navigate('Main');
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

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Icono + Título */}
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={['#0FA3B1', '#81DC5A']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconCircle}
          >
            <MaterialIcons name="payment" size={36} color="#fff" />
          </LinearGradient>
        </View>

        <Text style={styles.title}>Método de pago</Text>
        <Text style={styles.subtitle}>
          Agregá un método para pujar en las subastas. Podés hacerlo ahora o más adelante desde tu perfil.
        </Text>

        {/* Opciones */}
        <View style={styles.list}>
          {PAYMENT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.screen}
              style={styles.card}
              onPress={() => handleSelectMethod(opt.screen)}
              activeOpacity={0.82}
            >
              <View style={styles.cardIconBox}>
                <MaterialIcons name={opt.icon} size={26} color={colors.primaryContainer} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{opt.title}</Text>
                <Text style={styles.cardDescription}>{opt.description}</Text>
              </View>
              <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* Omitir */}
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip} activeOpacity={0.75}>
          <Text style={styles.skipText}>Omitir por ahora</Text>
          <MaterialIcons name="arrow-forward" size={16} color={colors.textMuted} />
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },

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

  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.huge,
    alignItems: 'center',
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
    paddingHorizontal: spacing.sm,
  },

  list: {
    width: '100%',
    gap: spacing.md,
    marginBottom: spacing.xxxl,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 16,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  cardIconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(15,163,177,0.09)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.lg,
  },
  cardText: { flex: 1 },
  cardTitle: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: 3,
  },
  cardDescription: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  skipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  skipText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
});
