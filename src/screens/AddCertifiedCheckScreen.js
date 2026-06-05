import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { createCertifiedCheck } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 2;

export default function AddCertifiedCheckScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [image, setImage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');

  const clearImageError = () => {
    if (errors.image) setErrors((current) => ({ ...current, image: undefined }));
    if (formError) setFormError('');
  };

  const handleBack = () => {
    if (fromRegistration) navigation.navigate('RegistrationPayment');
    else navigation.navigate('PaymentMethods');
  };

  const handleTabPress = (idx) => {
    if (idx === ACTIVE_TAB) return;
    if (idx === 0) navigation.navigate('AddCreditCard', { fromRegistration });
    else navigation.navigate('AddBankAccount', { fromRegistration });
  };

  const pickImage = async () => {
    try {
      const { status, canAskAgain } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        setErrors((current) => ({
          ...current,
          image: canAskAgain
            ? 'Habilita el acceso a la galeria para seleccionar la imagen del cheque.'
            : 'El permiso de galeria esta bloqueado. Habilitalo desde la configuracion del telefono.',
        }));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets?.length > 0) {
        setImage(result.assets[0]);
        clearImageError();
      }
    } catch {
      setErrors((current) => ({
        ...current,
        image: 'No se pudo abrir la galeria en este dispositivo.',
      }));
    }
  };

  const validate = () => {
    const nextErrors = {};
    if (!image) nextErrors.image = 'Selecciona una imagen del cheque certificado.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const finishSuccessfully = async () => {
    if (fromRegistration) {
      await clearRegistrationState();
      navigation.getParent()?.navigate('Main');
    } else {
      navigation.navigate('PaymentMethods');
    }
  };

  const handleSubmit = async () => {
    setFormError('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      await createCertifiedCheck({ chequeImagen: image });
      await finishSuccessfully();
    } catch (err) {
      const status = err?.status;
      if (!status) {
        setFormError('No se pudo conectar con el servidor. Verifica que el backend este corriendo.');
      } else if (status === 400 || status === 422) {
        setFormError(err?.message ?? 'Revisa la imagen enviada.');
      } else if (status === 409) {
        setFormError(err?.message ?? 'Este cheque ya fue registrado.');
      } else {
        setFormError(err?.message ?? 'No se pudo enviar el cheque. Intenta de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={handleBack} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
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

        <Text style={styles.description}>
          Subi una imagen nitida de tu cheque certificado.
        </Text>

        <View style={styles.uploadSection}>
          <Text style={styles.uploadLabel}>Copia del Cheque</Text>
          <TouchableOpacity
            style={[
              styles.uploadArea,
              image && styles.uploadAreaFilled,
              errors.image && styles.uploadAreaError,
            ]}
            onPress={pickImage}
            activeOpacity={0.8}
          >
            {image ? (
              <Image source={{ uri: image.uri }} style={styles.uploadImage} resizeMode="cover" />
            ) : (
              <View style={styles.uploadEmpty}>
                <View style={styles.uploadIconCircle}>
                  <MaterialIcons name="photo-camera" size={32} color={colors.primaryContainer} />
                </View>
                <Text style={styles.uploadEmptyText}>Subir copia del cheque</Text>
              </View>
            )}
          </TouchableOpacity>

          {!!errors.image && <Text style={styles.fieldError}>{errors.image}</Text>}

          {image && (
            <TouchableOpacity style={styles.changeBtn} onPress={pickImage} activeOpacity={0.7}>
              <MaterialIcons name="edit" size={15} color={colors.primaryContainer} />
              <Text style={styles.changeBtnText}>Cambiar imagen</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.securityNote}>
          <MaterialIcons name="verified-user" size={16} color={colors.primary} style={{ marginTop: 1 }} />
          <Text style={styles.securityNoteText}>
            Tus datos estan protegidos. El cheque sera validado por nuestro departamento financiero en un plazo de 24-48h.
          </Text>
        </View>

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
              <Text style={styles.ctaBtnText}>Subir Cheque</Text>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>

      {!fromRegistration && <BottomNavBar navigation={navigation} activeTab="perfil" />}
    </SafeAreaView>
  );
}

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
    marginBottom: spacing.xxl,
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
  description: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.xxl,
    lineHeight: 20,
    fontWeight: typography.fontWeightMedium,
  },
  uploadSection: {
    marginBottom: spacing.xxl,
  },
  uploadLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginLeft: 4,
  },
  uploadArea: {
    aspectRatio: 1.6,
    width: '100%',
    borderRadius: 16,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  uploadAreaFilled: {
    borderStyle: 'solid',
    borderColor: colors.primaryContainer,
  },
  uploadAreaError: {
    borderColor: colors.error,
    backgroundColor: colors.errorLight,
  },
  uploadEmpty: {
    alignItems: 'center',
    gap: spacing.md,
  },
  uploadIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(15,163,177,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadEmptyText: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
  },
  uploadImage: {
    width: '100%',
    height: '100%',
  },
  fieldError: {
    fontSize: typography.fontSizeXS,
    color: colors.error,
    marginTop: spacing.xs,
    marginLeft: 4,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.md,
    alignSelf: 'flex-end',
  },
  changeBtnText: {
    fontSize: 12,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    marginBottom: spacing.xxl,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 11,
    color: colors.textSecondary,
    lineHeight: 17,
    fontWeight: typography.fontWeightMedium,
  },
  formError: {
    color: colors.error,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  ctaWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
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
