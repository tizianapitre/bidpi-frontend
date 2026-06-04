import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavBar from '../components/BottomNavBar';
import { createCertifiedCheck } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';
import { clearRegistrationState } from '../utils/storage';

const TABS = ['Tarjeta', 'Banco', 'Cheque'];
const ACTIVE_TAB = 2;

export default function AddCertifiedCheckScreen({ navigation, route }) {
  const fromRegistration = route.params?.fromRegistration ?? false;

  const [image, setImage]         = useState(null);
  const [submitting, setSubmitting] = useState(false);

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
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permiso denegado',
        'Se necesita acceso a la galería para seleccionar la imagen del cheque.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.85,
    });
    if (!result.canceled && result.assets?.length > 0) {
      setImage(result.assets[0]);
    }
  };

  const handleSubmit = async () => {
    if (!image) {
      Alert.alert('Campo requerido', 'Seleccioná una imagen del cheque certificado.');
      return;
    }
    setSubmitting(true);
    try {
      await createCertifiedCheck({ chequeImagen: image });
      Alert.alert('Cheque enviado', 'Tu cheque fue enviado para verificación.', [
        {
          text: 'OK',
          onPress: async () => {
            if (fromRegistration) {
              await clearRegistrationState();
              navigation.getParent()?.navigate('Main');
            } else {
              navigation.navigate('PaymentMethods');
            }
          },
        },
      ]);
    } catch (err) {
      const status = err?.status;
      if (!status) {
        Alert.alert('Sin conexión', 'No se pudo conectar con el servidor. Verificá que el backend esté corriendo.');
      } else if (status === 400) {
        Alert.alert('Imagen inválida', 'Revisá la imagen enviada.');
      } else if (status === 409) {
        Alert.alert('Ya registrado', 'Este cheque ya fue registrado.');
      } else if (status === 422) {
        Alert.alert('Archivo inválido', 'El archivo enviado no es válido.');
      } else {
        Alert.alert('Error', err?.message ?? 'No se pudo enviar el cheque. Intentá de nuevo.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={handleBack}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={22} color={colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Tabs ─────────────────────────────────────────────────────── */}
        <View style={styles.tabRow}>
          {TABS.map((tab, idx) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabPill, idx === ACTIVE_TAB && styles.tabPillActive]}
              onPress={() => handleTabPress(idx)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabText, idx === ACTIVE_TAB && styles.tabTextActive]}>
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Descripción ──────────────────────────────────────────────── */}
        <Text style={styles.description}>
          Subí una imagen nítida de tu cheque certificado.
        </Text>

        {/* ── Área de carga ────────────────────────────────────────────── */}
        <View style={styles.uploadSection}>
          <Text style={styles.uploadLabel}>Copia del Cheque</Text>
          <TouchableOpacity
            style={[styles.uploadArea, image && styles.uploadAreaFilled]}
            onPress={pickImage}
            activeOpacity={0.8}
          >
            {image ? (
              <Image
                source={{ uri: image.uri }}
                style={styles.uploadImage}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.uploadEmpty}>
                <View style={styles.uploadIconCircle}>
                  <MaterialIcons name="photo-camera" size={32} color={colors.primaryContainer} />
                </View>
                <Text style={styles.uploadEmptyText}>Subir copia del cheque</Text>
              </View>
            )}
          </TouchableOpacity>

          {image && (
            <TouchableOpacity style={styles.changeBtn} onPress={pickImage} activeOpacity={0.7}>
              <MaterialIcons name="edit" size={15} color={colors.primaryContainer} />
              <Text style={styles.changeBtnText}>Cambiar imagen</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ── Nota de seguridad ────────────────────────────────────────── */}
        <View style={styles.securityNote}>
          <MaterialIcons name="verified-user" size={16} color={colors.primary} style={{ marginTop: 1 }} />
          <Text style={styles.securityNoteText}>
            Tus datos están protegidos. El cheque será validado por nuestro departamento financiero en un plazo de 24-48h.
          </Text>
        </View>

        {/* ── CTA ─────────────────────────────────────────────────────── */}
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

  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    backgroundColor: 'rgba(248,249,250,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  headerSpacer: { width: 40 },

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
