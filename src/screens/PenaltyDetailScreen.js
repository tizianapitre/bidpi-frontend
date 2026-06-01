import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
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
import { useAuth } from '../context/AuthContext';
import { payPenalty } from '../services/penaltyService';
import { colors, spacing, typography } from '../theme';

// ─── Mock de fallback ────────────────────────────────────────────────────────
// Cuando el backend implemente GET /api/me/penalties/{id}, reemplazá este mock
// con la llamada real en un useEffect y mapeá los campos del response aquí abajo.
const MOCK_PENALTY = {
  id: 1,
  importe: 1700,
  producto: 'Reloj Chronos Heritage',
  motivo: 'Multa por mora',
  fecha: '2026-05-12',
  subastaId: '#992-AX',
  estado: 'PENDIENTE',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDate = (dateStr) => {
  if (!dateStr) return 'No disponible';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return 'No disponible';
  const [y, m, d] = parts;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
};

const formatAmount = (n) =>
  n != null ? Number(n).toLocaleString('es-AR') : '—';

// ─── Mapeo de campos ──────────────────────────────────────────────────────────
// Normaliza tanto el formato del mock de PenaltiesScreen como el del backend
// futuro hacia los nombres de campo que usa esta pantalla.
const normalizePenalty = (raw) => ({
  id:        raw?.id                               ?? MOCK_PENALTY.id,
  importe:   raw?.monto    ?? raw?.importe         ?? MOCK_PENALTY.importe,
  producto:  raw?.tipo     ?? raw?.producto        ?? MOCK_PENALTY.producto,
  motivo:    raw?.descripcion ?? raw?.motivo       ?? MOCK_PENALTY.motivo,
  fecha:     raw?.fecha                            ?? MOCK_PENALTY.fecha,
  subastaId: raw?.subasta  ?? raw?.subastaId       ?? MOCK_PENALTY.subastaId,
  estado:    raw?.estado                           ?? MOCK_PENALTY.estado,
});

// ─── Opciones de pago ─────────────────────────────────────────────────────────
const PAYMENT_OPTIONS = ['Tarjeta', 'Banco', 'Cheque'];

// ─── Componente ───────────────────────────────────────────────────────────────
export default function PenaltyDetailScreen({ navigation, route }) {
  const { user } = useAuth();
  const penalty = normalizePenalty(route.params?.penalty ?? null);

  const [selectedMethod, setSelectedMethod] = useState(PAYMENT_OPTIONS[0]);
  const [paying, setPaying] = useState(false);

  const inicial = (user?.nombre ?? 'U').charAt(0).toUpperCase();

  const openMethodPicker = () => {
    Alert.alert(
      'Medio de Pago',
      'Seleccioná un medio de pago',
      [
        ...PAYMENT_OPTIONS.map((opt) => ({
          text: opt,
          onPress: () => setSelectedMethod(opt),
        })),
        { text: 'Cancelar', style: 'cancel' },
      ]
    );
  };

  const handlePay = () => {
    Alert.alert(
      'Confirmar pago',
      `¿Pagár $${formatAmount(penalty.importe)} con ${selectedMethod}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Pagar',
          onPress: async () => {
            setPaying(true);
            try {
              // Cuando el backend implemente POST /api/me/penalties/{id}/pay,
              // podés pasar también el medioPago: { medioPago: selectedMethod }
              await payPenalty(penalty.id);
              Alert.alert('Pago exitoso', 'La multa fue pagada correctamente.', [
                { text: 'OK', onPress: () => navigation.goBack() },
              ]);
            } catch {
              Alert.alert('Error', 'No se pudo procesar el pago. Intentá de nuevo.');
            } finally {
              setPaying(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.closeBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <MaterialIcons name="close" size={22} color={colors.textMuted} />
          </TouchableOpacity>
          <Text style={styles.headerLogo}>bidpi</Text>
        </View>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarText}>{inicial}</Text>
        </View>
      </View>

      {/* ── Contenido ──────────────────────────────────────────────────── */}
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Importe principal */}
        <View style={styles.amountSection}>
          <Text style={styles.amountEyebrow}>Total a pagar</Text>
          <View style={styles.amountRow}>
            <Text style={styles.amountCurrency}>$</Text>
            <Text style={styles.amountValue}>{formatAmount(penalty.importe)}</Text>
          </View>
        </View>

        {/* Card de información */}
        <View style={styles.infoCard}>
          <InfoRow label="Producto"   value={penalty.producto} />
          <Divider />
          <InfoRow label="Motivo"     value={penalty.motivo} />
          <Divider />
          <InfoRow label="Fecha"      value={formatDate(penalty.fecha)} />
          <Divider />
          <InfoRow label="Subasta ID" value={penalty.subastaId} mono />
        </View>

        {/* Selector de medio de pago */}
        <View style={styles.paymentSection}>
          <Text style={styles.paymentLabel}>Medio de Pago</Text>
          <TouchableOpacity
            style={styles.pickerRow}
            onPress={openMethodPicker}
            activeOpacity={0.8}
          >
            <Text style={styles.pickerValue}>{selectedMethod}</Text>
            <MaterialIcons name="expand-more" size={22} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Botón PAGAR AHORA */}
        <View style={styles.ctaSection}>
          <TouchableOpacity
            onPress={handlePay}
            activeOpacity={0.88}
            disabled={paying}
            style={[styles.ctaWrapper, paying && { opacity: 0.7 }]}
          >
            <LinearGradient
              colors={['#0FA3B1', '#81DC5A']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              {paying ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.ctaBtnText}>PAGAR AHORA</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <MaterialIcons name="lock" size={14} color={colors.textMuted} />
          <Text style={styles.footerText}>Pago Seguro Encriptado</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────
function InfoRow({ label, value, mono }) {
  return (
    <View style={rowStyles.row}>
      <Text style={rowStyles.label}>{label}</Text>
      <Text style={[rowStyles.value, mono && rowStyles.mono]} numberOfLines={2}>
        {value ?? '—'}
      </Text>
    </View>
  );
}

function Divider() {
  return <View style={rowStyles.divider} />;
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  label: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
    flex: 1,
  },
  value: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  mono: {
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    opacity: 0.5,
  },
});

// ─── Estilos principales ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },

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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  closeBtn: {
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
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxl,
    justifyContent: 'space-between',
  },

  // Importe
  amountSection: {
    marginBottom: spacing.huge,
  },
  amountEyebrow: {
    fontSize: 12,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.7,
    marginBottom: 4,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  amountCurrency: {
    fontSize: 24,
    fontWeight: '300',
    color: colors.textSecondary,
    lineHeight: 68,
  },
  amountValue: {
    fontSize: 64,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -3,
    lineHeight: 72,
  },

  // Info card
  infoCard: {
    backgroundColor: colors.inputBg,
    borderRadius: 12,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
    marginBottom: spacing.huge,
  },

  // Payment
  paymentSection: {
    marginBottom: spacing.huge,
  },
  paymentLabel: {
    fontSize: 12,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    opacity: 0.7,
    marginBottom: spacing.lg,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(188,201,203,0.4)',
  },
  pickerValue: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
  },

  // CTA
  ctaSection: {
    marginBottom: spacing.xxl,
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
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  ctaBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },

  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.xxl,
  },
  footerText: {
    fontSize: 10,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
});
