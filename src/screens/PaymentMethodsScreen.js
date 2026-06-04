import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { deletePaymentMethod, getPaymentMethods } from '../services/paymentMethodService';
import { colors, spacing, typography } from '../theme';

const TYPE_CONFIG = {
  CREDIT_CARD:     { icon: 'credit-card',    label: 'Tarjeta de Crédito' },
  BANK_ACCOUNT:    { icon: 'account-balance', label: 'Cuenta Bancaria' },
  CERTIFIED_CHECK: { icon: 'receipt',         label: 'Cheque Certificado' },
};

export default function PaymentMethodsScreen({ navigation }) {
  const { user } = useAuth();
  const [methods, setMethods]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [deleting, setDeleting] = useState(null);

  const inicial = (user?.nombre ?? 'U').charAt(0).toUpperCase();

  const fetchMethods = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPaymentMethods();
      setMethods(Array.isArray(data) ? data : []);
    } catch {
      setError('No se pudieron cargar los métodos de pago.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchMethods(); }, [fetchMethods]));

  const handleDelete = (method) => {
    Alert.alert(
      'Eliminar método',
      `¿Eliminar "${method.descripcion}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeleting(method.id);
            try {
              await deletePaymentMethod(method.id);
              setMethods((prev) => prev.filter((m) => m.id !== method.id));
            } catch {
              Alert.alert('Error', 'No se pudo eliminar el método. Intentá de nuevo.');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const handleAdd = () => {
    navigation.navigate('AddCreditCard');
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.navigate('Profile')}
          activeOpacity={0.7}
        >
          <MaterialIcons name="arrow-back" size={22} color={colors.textMuted} />
        </TouchableOpacity>
        <Text style={styles.headerLogo}>bidpi</Text>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{inicial}</Text>
        </View>
      </View>

      {/* ── Contenido ──────────────────────────────────────────────────── */}
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Título */}
        <View style={styles.titleSection}>
          <Text style={styles.title}>Mis Métodos de Pago</Text>
          <Text style={styles.subtitle}>
            Gestioná tus tarjetas y cuentas bancarias para pujar con seguridad.
          </Text>
        </View>

        {/* Estado de carga */}
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={colors.primaryContainer} />
            <Text style={styles.stateText}>Cargando métodos...</Text>
          </View>
        ) : error ? (
          <View style={styles.centerState}>
            <MaterialIcons
              name="wifi-off"
              size={40}
              color={colors.textMuted}
              style={styles.stateIcon}
            />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchMethods} activeOpacity={0.8}>
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : methods.length === 0 ? (
          <View style={styles.centerState}>
            <MaterialIcons
              name="payment"
              size={40}
              color={colors.textMuted}
              style={styles.stateIcon}
            />
            <Text style={styles.stateText}>No tenés métodos de pago registrados.</Text>
            <Text style={styles.stateHint}>
              Agregá un método para poder pujar en las subastas.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {methods.map((method) => (
              <PaymentCard
                key={method.id}
                method={method}
                onDelete={handleDelete}
                isDeleting={deleting === method.id}
              />
            ))}
          </View>
        )}

        {/* Bloque de seguridad */}
        <View style={styles.securityBlock}>
          <MaterialIcons name="verified-user" size={26} color={colors.textMuted} style={styles.securityIcon} />
          <Text style={styles.securityText}>
            Tus datos están encriptados y protegidos con seguridad bancaria.
          </Text>
        </View>

        {/* CTA */}
        <View style={styles.ctaSection}>
          <TouchableOpacity onPress={handleAdd} activeOpacity={0.88} style={styles.ctaWrapper}>
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              <MaterialIcons name="add-circle" size={20} color="#fff" style={styles.ctaIcon} />
              <Text style={styles.ctaBtnText}>Agregar nuevo método</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

// ─── PaymentCard ──────────────────────────────────────────────────────────────
function PaymentCard({ method, onDelete, isDeleting }) {
  const config = TYPE_CONFIG[method.type] ?? { icon: 'payment', label: 'Método de Pago' };
  const verified = method.verificado === true;
  // Reemplaza 'OTHER' (marca por defecto antigua) con 'Tarjeta' en la descripción.
  const displayDesc = (method.descripcion ?? config.label)
    .replace(/^OTHER\b/, 'Tarjeta')
    .replace(/\ben revision\b/gi, 'en revisión');

  return (
    <View style={cardStyles.card}>
      <View style={cardStyles.left}>
        <View style={cardStyles.iconBox}>
          <MaterialIcons name={config.icon} size={24} color={colors.primary} />
        </View>
        <View style={cardStyles.info}>
          <Text style={cardStyles.description} numberOfLines={2}>
            {displayDesc}
          </Text>
          <View style={[cardStyles.badge, verified ? cardStyles.badgeVerified : cardStyles.badgePending]}>
            <Text style={[cardStyles.badgeText, verified ? cardStyles.badgeTextVerified : cardStyles.badgeTextPending]}>
              {verified ? 'Verificado' : 'En verificación'}
            </Text>
          </View>
        </View>
      </View>

      <View style={cardStyles.actions}>
        {isDeleting ? (
          <ActivityIndicator size="small" color={colors.textMuted} />
        ) : (
          <TouchableOpacity
            style={cardStyles.deleteBtn}
            onPress={() => onDelete(method)}
            activeOpacity={0.7}
          >
            <MaterialIcons name="delete" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

// ─── Estilos card ─────────────────────────────────────────────────────────────
const cardStyles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.lg,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: 6,
  },
  description: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    flexShrink: 1,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  badgeVerified: {
    backgroundColor: '#99F670',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  badgeTextVerified: {
    color: '#267200',
  },
  badgeTextPending: {
    color: '#B45309',
  },
  actions: {
    marginLeft: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 36,
  },
  deleteBtn: {
    padding: 6,
    borderRadius: 8,
  },
});

// ─── Estilos principales ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: { flex: 1 },

  // Header
  header: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    backgroundColor: 'rgba(248,249,250,0.9)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLogo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
  },

  // Scroll
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },

  // Título
  titleSection: {
    marginBottom: spacing.huge,
  },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: spacing.sm,
  },
  subtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    lineHeight: 20,
  },

  // Lista
  list: {
    marginBottom: spacing.xxl,
  },

  // Estados centrales
  centerState: {
    alignItems: 'center',
    paddingVertical: spacing.huge,
    marginBottom: spacing.xxl,
  },
  stateIcon: {
    marginBottom: spacing.lg,
  },
  stateText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  stateHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
  errorText: {
    fontSize: typography.fontSizeSM,
    color: colors.error,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    marginBottom: spacing.xl,
  },
  retryBtn: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: colors.primaryContainer,
  },
  retryBtnText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
    letterSpacing: 0.5,
  },

  // Bloque de seguridad
  securityBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: 12,
    padding: spacing.xl,
    marginBottom: spacing.huge,
    opacity: 0.65,
    gap: spacing.lg,
  },
  securityIcon: {},
  securityText: {
    flex: 1,
    fontSize: 12,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
    lineHeight: 18,
  },

  // CTA
  ctaSection: {
    marginBottom: spacing.md,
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
  ctaBtn: {
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  ctaIcon: {
    marginRight: spacing.sm,
  },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
  },
});
