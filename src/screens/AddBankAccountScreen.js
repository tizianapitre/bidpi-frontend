import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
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
import AppConfirmDialog from '../components/AppConfirmDialog';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { createBankAccount } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 1;

export default function AddBankAccountScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [titular, setTitular] = useState('');
  const [banco, setBanco] = useState('');
  const [cbu, setCbu] = useState('');
  const [arsChecked, setArsChecked] = useState(false);
  const [usdChecked, setUsdChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successVisible, setSuccessVisible] = useState(false);

  const clearFieldError = (field) => {
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
    if (formError) setFormError('');
  };

  const handleBack = () => {
    if (fromRegistration) navigation.navigate('RegistrationPayment');
    else navigation.navigate('PaymentMethods');
  };

  const handleTabPress = (idx) => {
    if (idx === ACTIVE_TAB) return;
    if (idx === 0) navigation.navigate('AddCreditCard', { fromRegistration });
    else navigation.navigate('AddCertifiedCheck', { fromRegistration });
  };

  const validate = () => {
    const nextErrors = {};
    const cbuClean = cbu.replace(/\s/g, '');

    if (!titular.trim()) nextErrors.titular = 'Ingresa el nombre del titular.';
    if (!banco.trim()) nextErrors.banco = 'Ingresa el nombre del banco.';
    if (!cbuClean) nextErrors.cbu = 'Ingresa el CBU.';
    else if (!/^\d+$/.test(cbuClean)) nextErrors.cbu = 'El CBU debe contener solo numeros.';
    else if (cbuClean.length !== 22) nextErrors.cbu = 'El CBU debe tener exactamente 22 digitos.';
    if (!arsChecked && !usdChecked) {
      nextErrors.moneda = 'Selecciona la moneda de la cuenta (ARS o USD).';
    } else if (arsChecked && usdChecked) {
      nextErrors.moneda = 'Una cuenta bancaria solo admite una moneda.';
    }

    setErrors(nextErrors);
    return { valid: Object.keys(nextErrors).length === 0, cbuClean };
  };

  const finishSuccessfully = async () => {
    setSuccessVisible(false);
    if (fromRegistration) {
      await clearRegistrationState();
      navigation.getParent()?.navigate('Main');
    } else {
      navigation.navigate('PaymentMethods');
    }
  };

  const handleSubmit = async () => {
    setFormError('');
    const { valid, cbuClean } = validate();
    if (!valid) return;

    setSubmitting(true);
    try {
      await createBankAccount({
        titular: titular.trim(),
        cbu: cbuClean,
        banco: banco.trim(),
        moneda: arsChecked ? 'ARS' : 'USD',
      });
      setSuccessVisible(true);
    } catch (err) {
      const status = err?.status;
      if (!status) {
        setFormError('No se pudo conectar con el servidor. Verifica que el backend este corriendo.');
      } else if (status === 400 || status === 422) {
        setFormError(err?.message ?? 'Revisa los datos ingresados.');
      } else if (status === 409) {
        setFormError(err?.message ?? 'Este medio de pago ya esta registrado.');
      } else {
        setFormError(err?.message ?? 'No se pudo guardar la cuenta. Intenta de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={handleBack} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={64}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.tabRow}>
            {TABS.map((tab, idx) => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabPill, idx === ACTIVE_TAB && styles.tabPillActive]}
                onPress={() => handleTabPress(idx)}
                activeOpacity={0.8}
              >
                <Text style={[styles.tabText, idx === ACTIVE_TAB && styles.tabTextActive]}>{tab}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.illustrationWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.illustration}
            >
              <MaterialIcons name="account-balance" size={64} color="rgba(255,255,255,0.92)" />
              <Text style={styles.illustrationTitle}>Transferencia Bancaria</Text>
              <Text style={styles.illustrationSubtitle}>
                Vincula tu cuenta para retiros y depositos rapidos
              </Text>
            </LinearGradient>
          </View>

          <View style={styles.form}>
            <FormField label="Titular de la Cuenta" error={errors.titular}>
              <TextInput
                style={[styles.input, errors.titular && styles.inputError]}
                placeholder="Ej. Juan Perez"
                placeholderTextColor={colors.textMuted}
                value={titular}
                onChangeText={(value) => {
                  setTitular(value);
                  clearFieldError('titular');
                }}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="Nombre del Banco" error={errors.banco}>
              <TextInput
                style={[styles.input, errors.banco && styles.inputError]}
                placeholder="Ej. BBVA, Santander..."
                placeholderTextColor={colors.textMuted}
                value={banco}
                onChangeText={(value) => {
                  setBanco(value);
                  clearFieldError('banco');
                }}
                autoCapitalize="words"
              />
            </FormField>

            <FormField label="CBU / Numero de Cuenta" error={errors.cbu}>
              <View style={[styles.inputRow, errors.cbu && styles.inputError]}>
                <TextInput
                  style={[styles.input, styles.inputRowField]}
                  placeholder="22 digitos"
                  placeholderTextColor={colors.textMuted}
                  value={cbu}
                  onChangeText={(value) => {
                    setCbu(value.replace(/\D/g, '').slice(0, 22));
                    clearFieldError('cbu');
                  }}
                  keyboardType="numeric"
                  maxLength={22}
                />
                <MaterialIcons
                  name="account-balance-wallet"
                  size={22}
                  color={colors.textMuted}
                  style={styles.inputRowIcon}
                />
              </View>
            </FormField>
          </View>

          <FormField label="Selecciona la moneda de la cuenta" error={errors.moneda}>
            <View style={styles.checkboxGroup}>
              <TouchableOpacity
                style={[styles.checkboxRow, errors.moneda && styles.choiceError]}
                onPress={() => {
                  setArsChecked((value) => !value);
                  clearFieldError('moneda');
                }}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={arsChecked ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={arsChecked ? colors.primaryContainer : colors.textMuted}
                />
                <Text style={styles.checkboxLabel}>ARS</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.checkboxRow, errors.moneda && styles.choiceError]}
                onPress={() => {
                  setUsdChecked((value) => !value);
                  clearFieldError('moneda');
                }}
                activeOpacity={0.7}
              >
                <MaterialIcons
                  name={usdChecked ? 'check-box' : 'check-box-outline-blank'}
                  size={24}
                  color={usdChecked ? colors.primaryContainer : colors.textMuted}
                />
                <Text style={styles.checkboxLabel}>USD</Text>
              </TouchableOpacity>
            </View>
          </FormField>

          {!!formError && <Text style={styles.formError}>{formError}</Text>}

          <TouchableOpacity
            onPress={handleSubmit}
            activeOpacity={0.88}
            disabled={submitting}
            style={[styles.ctaWrapper, submitting && { opacity: 0.7 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.ctaBtnText}>Vincular Banco</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {!fromRegistration && <BottomNavBar navigation={navigation} activeTab="perfil" />}
      <AppConfirmDialog
        visible={successVisible}
        tone="success"
        title="Metodo agregado"
        message="Tu cuenta bancaria fue vinculada correctamente."
        confirmLabel="Aceptar"
        showCancel={false}
        onConfirm={finishSuccessfully}
      />
    </SafeAreaView>
  );
}

function FormField({ label, error, children }) {
  return (
    <View style={fieldStyles.wrap}>
      <Text style={fieldStyles.label}>{label}</Text>
      {children}
      {!!error && <Text style={fieldStyles.error}>{error}</Text>}
    </View>
  );
}

const fieldStyles = StyleSheet.create({
  wrap: { marginBottom: spacing.xl },
  label: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  error: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    marginTop: spacing.xs,
    marginLeft: 4,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl,
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.huge,
  },
  tabPill: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: colors.surfaceContainer,
  },
  tabPillActive: { backgroundColor: colors.primaryContainer },
  tabText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
  },
  tabTextActive: { fontWeight: typography.fontWeightBold, color: '#fff' },
  illustrationWrapper: {
    aspectRatio: 1.586,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: spacing.huge,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  illustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  illustrationTitle: {
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightExtraBold,
    color: '#fff',
    textAlign: 'center',
  },
  illustrationSubtitle: {
    fontSize: typography.fontSizeSM,
    color: 'rgba(255,255,255,0.82)',
    textAlign: 'center',
    lineHeight: 20,
  },
  form: { marginBottom: spacing.lg },
  input: {
    height: 56,
    paddingHorizontal: spacing.xl,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.inputBg,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  inputRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingRight: spacing.xl,
  },
  inputError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  inputRowField: {
    flex: 1,
    backgroundColor: 'transparent',
    borderRadius: 0,
    borderWidth: 0,
    paddingRight: spacing.sm,
  },
  inputRowIcon: { marginLeft: spacing.sm },
  checkboxGroup: { gap: spacing.sm },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.inputBg,
  },
  choiceError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  checkboxLabel: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightMedium,
    color: colors.textPrimary,
  },
  formError: {
    color: colors.error,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  ctaWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: spacing.xxl,
    shadowColor: '#0FA3B1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 6,
  },
  ctaBtn: { height: 64, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
  },
});
