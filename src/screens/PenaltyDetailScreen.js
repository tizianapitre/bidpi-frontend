import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import { getPaymentMethods } from '../services/paymentMethodService';
import { getPenalty, payPenalty } from '../services/penaltyService';
import { colors, spacing, typography } from '../theme';

// ─── Config ──────────────────────────────────────────────────────────────────
const PAYMENT_TYPE_CONFIG = {
  CREDIT_CARD:     { icon: 'credit-card',    label: 'Tarjeta de Crédito' },
  BANK_ACCOUNT:    { icon: 'account-balance', label: 'Cuenta Bancaria' },
  CERTIFIED_CHECK: { icon: 'receipt',        label: 'Cheque Certificado' },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDate = (dateStr) => {
  if (!dateStr) return 'No disponible';
  const datePart = String(dateStr).split('T')[0];
  const parts = datePart.split('-');
  if (parts.length !== 3) return 'No disponible';
  const [y, m, d] = parts;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
};

const formatDateTime = (dateStr) => {
  if (!dateStr) return 'No disponible';
  const [datePart, timePart] = String(dateStr).split('T');
  const parts = datePart.split('-');
  if (parts.length !== 3) return 'No disponible';
  const [y, m, d] = parts;
  const time = timePart ? timePart.substring(0, 5) : null;
  return time
    ? `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y} ${time}hs`
    : `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
};

const formatAmount = (n) =>
  n != null ? Number(n).toLocaleString('es-AR') : '—';

const estadoLabel = (estado) => {
  const map = {
    PENDIENTE:          'Pendiente',
    PAGADA:             'Pagada',
    DERIVADA_JUSTICIA:  'Derivada a la Justicia',
  };
  return map[estado] ?? estado;
};

// ─── Normalización ────────────────────────────────────────────────────────────
// Acepta tanto el objeto normalizado de PenaltiesScreen (monto, tipo, fecha)
// como la respuesta cruda del backend (importe, motivo, fechaCreacion, vencimiento...).
const normalizePenalty = (raw) => ({
  id:              raw?.id ?? null,
  importe:         raw?.importe != null ? Number(raw.importe)
                 : raw?.monto   != null ? Number(raw.monto)
                 : null,
  motivo:          raw?.motivo ?? raw?.descripcion ?? raw?.tipo ?? null,
  fecha:           raw?.fechaCreacion
                     ? String(raw.fechaCreacion).split('T')[0]
                     : raw?.fecha ?? null,
  referencia:      raw?.referencia
                 ?? (raw?.compraId != null ? `Compra #${raw.compraId}` : null)
                 ?? null,
  estado:          raw?.estado ? String(raw.estado).toUpperCase() : null,
  vencimiento:     raw?.vencimiento ?? null,
  fechaPago:       raw?.fechaPago ?? null,
  paymentMethodId: raw?.paymentMethodId ?? null,
});

// ─── Componente ───────────────────────────────────────────────────────────────
export default function PenaltyDetailScreen({ navigation, route }) {
  const penaltyId = route.params?.penaltyId ?? null;

  // Inicializa con los datos recibidos por params (respuesta rápida),
  // luego se actualiza con el fetch real al backend.
  const [penalty, setPenalty] = useState(
    normalizePenalty(route.params?.penalty ?? null)
  );

  // Modal de selección de método de pago
  const [modalVisible, setModalVisible]         = useState(false);
  const [paymentMethods, setPaymentMethods]     = useState([]);
  const [loadingMethods, setLoadingMethods]     = useState(false);
  const [selectedMethodId, setSelectedMethodId] = useState(null);
  const [paying, setPaying]                     = useState(false);
  const [payError, setPayError]                 = useState(null);
  const [paySuccess, setPaySuccess]             = useState(false);

  // Fetch silencioso al montar: trae vencimiento, fechaPago y estado actualizado
  useEffect(() => {
    if (!penaltyId) return;
    getPenalty(penaltyId)
      .then((raw) => setPenalty(normalizePenalty(raw)))
      .catch(() => {}); // en error, quedan los datos de params
  }, [penaltyId]);

  // ── Handlers del modal ──────────────────────────────────────────────────────

  const handlePayPress = async () => {
    setModalVisible(true);
    setPayError(null);
    setSelectedMethodId(null);
    setLoadingMethods(true);
    try {
      const data = await getPaymentMethods();
      const all = Array.isArray(data) ? data : [];
      setPaymentMethods(all.filter((m) => m.verificado === true));
    } catch {
      setPayError('No se pudieron cargar los métodos de pago.');
    } finally {
      setLoadingMethods(false);
    }
  };

  const handleCloseModal = () => {
    if (paying) return;
    setModalVisible(false);
    setPayError(null);
    setSelectedMethodId(null);
  };

  const handleConfirmPay = async () => {
    if (!selectedMethodId || paying) return;
    setPaying(true);
    setPayError(null);
    try {
      const updated = await payPenalty(penaltyId, selectedMethodId);
      setPenalty(normalizePenalty(updated));
      setPaySuccess(true);
      setModalVisible(false);
    } catch (err) {
      const status = err?.status;
      const message = err?.message ?? 'No se pudo procesar el pago. Intentá de nuevo.';
      if (status === 422) {
        // La multa venció: el backend ya la derivó a justicia
        setPenalty((prev) => ({ ...prev, estado: 'DERIVADA_JUSTICIA' }));
        setModalVisible(false);
      } else if (status === 409) {
        // La multa ya estaba pagada: sincronizar con backend
        getPenalty(penaltyId)
          .then((raw) => setPenalty(normalizePenalty(raw)))
          .catch(() => {});
        setModalVisible(false);
      } else {
        setPayError(message);
      }
    } finally {
      setPaying(false);
    }
  };

  // ── Derivados de estado ─────────────────────────────────────────────────────
  const isPending = penalty.estado === 'PENDIENTE';
  const isPagada  = penalty.estado === 'PAGADA';
  const isDerived = penalty.estado === 'DERIVADA_JUSTICIA';

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <BackHeader onBack={() => navigation.goBack()} />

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
            {penalty.importe != null ? (
              <>
                <Text style={styles.amountCurrency}>$</Text>
                <Text style={styles.amountValue}>{formatAmount(penalty.importe)}</Text>
              </>
            ) : (
              <Text style={styles.amountValue}>—</Text>
            )}
          </View>
        </View>

        {/* Card de información */}
        <View style={styles.infoCard}>
          <InfoRow label="Motivo" value={penalty.motivo ?? 'Sin motivo'} multiline />
          {penalty.fecha != null && (
            <>
              <Divider />
              <InfoRow label="Fecha" value={formatDate(penalty.fecha)} />
            </>
          )}
          {penalty.referencia != null && (
            <>
              <Divider />
              <InfoRow label="Referencia" value={penalty.referencia} mono />
            </>
          )}
          {penalty.estado != null && (
            <>
              <Divider />
              <InfoRow label="Estado" value={estadoLabel(penalty.estado)} />
            </>
          )}
          {isPending && penalty.vencimiento != null && (
            <>
              <Divider />
              <InfoRow label="Vence" value={formatDateTime(penalty.vencimiento)} />
            </>
          )}
          {isPagada && penalty.fechaPago != null && (
            <>
              <Divider />
              <InfoRow label="Fecha de pago" value={formatDateTime(penalty.fechaPago)} />
            </>
          )}
        </View>

        {/* Banner de éxito (visible tras pago exitoso) */}
        {paySuccess && (
          <View style={styles.successBanner}>
            <MaterialIcons name="check-circle" size={18} color="#166534" />
            <Text style={styles.successText}>Multa pagada exitosamente.</Text>
          </View>
        )}

        {/* Sección CTA — varía según estado */}
        <View style={styles.ctaSection}>
          {isPending && (
            <TouchableOpacity
              style={styles.ctaWrapper}
              onPress={handlePayPress}
              activeOpacity={0.88}
            >
              <LinearGradient
                colors={[colors.gradientStart, colors.gradientEnd]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.ctaBtn}
              >
                <Text style={styles.ctaBtnText}>PAGAR MULTA</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          {isPagada && (
            <View style={[styles.statusBadge, { backgroundColor: '#DCFCE7' }]}>
              <MaterialIcons name="check-circle" size={20} color="#166534" />
              <Text style={[styles.statusBadgeText, { color: '#166534' }]}>
                Multa Pagada
              </Text>
            </View>
          )}

          {isDerived && (
            <View style={[styles.statusBadge, { backgroundColor: '#FEE2E2' }]}>
              <MaterialIcons name="gavel" size={20} color="#991B1B" />
              <Text style={[styles.statusBadgeText, { color: '#991B1B' }]}>
                Derivada a la Justicia
              </Text>
            </View>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <MaterialIcons name="lock" size={14} color={colors.textMuted} />
          <Text style={styles.footerText}>Pago Seguro Encriptado</Text>
        </View>
      </ScrollView>

      {/* ── Modal: selector de método de pago ──────────────────────────── */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseModal}
      >
        <View style={modalStyles.container}>
          {/* Overlay oscuro — toque fuera cierra el modal */}
          <Pressable style={StyleSheet.absoluteFill} onPress={handleCloseModal} />

          {/* Sheet inferior */}
          <View style={modalStyles.sheet}>
            <View style={modalStyles.handle} />
            <Text style={modalStyles.title}>Elegí cómo pagar</Text>
            <Text style={modalStyles.subtitle}>Solo se muestran métodos verificados.</Text>

            {/* Cargando métodos */}
            {loadingMethods && (
              <View style={modalStyles.centerState}>
                <ActivityIndicator size="large" color={colors.primaryContainer} />
                <Text style={modalStyles.stateText}>Cargando métodos...</Text>
              </View>
            )}

            {/* Sin métodos verificados */}
            {!loadingMethods && paymentMethods.length === 0 && payError == null && (
              <View style={modalStyles.centerState}>
                <MaterialIcons name="payment" size={36} color={colors.textMuted} />
                <Text style={modalStyles.stateText}>
                  No tenés métodos de pago verificados.
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setModalVisible(false);
                    navigation.navigate('PaymentMethods');
                  }}
                  style={modalStyles.linkBtn}
                >
                  <Text style={modalStyles.linkBtnText}>Agregar uno ahora</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Lista de métodos */}
            {!loadingMethods && paymentMethods.length > 0 && (
              <ScrollView
                style={modalStyles.methodList}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {paymentMethods.map((m) => {
                  const config = PAYMENT_TYPE_CONFIG[m.type] ?? {
                    icon: 'payment',
                    label: 'Método de pago',
                  };
                  const selected = selectedMethodId === m.id;
                  const displayDesc = (m.descripcion ?? config.label)
                    .replace(/\ben revision\b/gi, 'en revisión');
                  return (
                    <TouchableOpacity
                      key={String(m.id)}
                      style={[
                        modalStyles.methodRow,
                        selected && modalStyles.methodRowSelected,
                      ]}
                      onPress={() => setSelectedMethodId(m.id)}
                      activeOpacity={0.75}
                    >
                      <View
                        style={[
                          modalStyles.methodIcon,
                          selected && modalStyles.methodIconSelected,
                        ]}
                      >
                        <MaterialIcons
                          name={config.icon}
                          size={22}
                          color={selected ? '#fff' : colors.primary}
                        />
                      </View>
                      <View style={modalStyles.methodInfo}>
                        <Text style={modalStyles.methodLabel} numberOfLines={1}>
                          {displayDesc}
                        </Text>
                        <Text style={modalStyles.methodType}>{config.label}</Text>
                      </View>
                      {selected && (
                        <MaterialIcons
                          name="check-circle"
                          size={20}
                          color={colors.primaryContainer}
                        />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}

            {/* Error de pago */}
            {payError != null && (
              <View style={modalStyles.errorBanner}>
                <MaterialIcons name="error-outline" size={16} color={colors.error} />
                <Text style={modalStyles.errorText}>{payError}</Text>
              </View>
            )}

            {/* Botón confirmar */}
            {!loadingMethods && paymentMethods.length > 0 && (
              <TouchableOpacity
                style={[
                  modalStyles.confirmBtn,
                  (!selectedMethodId || paying) && modalStyles.confirmBtnDisabled,
                ]}
                onPress={handleConfirmPay}
                disabled={!selectedMethodId || paying}
                activeOpacity={0.85}
              >
                {paying ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={modalStyles.confirmBtnText}>CONFIRMAR PAGO</Text>
                )}
              </TouchableOpacity>
            )}

            {/* Cancelar */}
            <TouchableOpacity
              style={modalStyles.cancelBtn}
              onPress={handleCloseModal}
              disabled={paying}
              activeOpacity={0.7}
            >
              <Text style={[modalStyles.cancelBtnText, paying && { opacity: 0.4 }]}>
                Cancelar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Sub-componentes ──────────────────────────────────────────────────────────
function InfoRow({ label, value, mono, multiline }) {
  return (
    <View style={[rowStyles.row, multiline && rowStyles.rowMultiline]}>
      <Text style={[rowStyles.label, multiline && rowStyles.labelMultiline]}>{label}</Text>
      <Text
        style={[rowStyles.value, mono && rowStyles.mono, multiline && rowStyles.valueMultiline]}
        numberOfLines={multiline ? 0 : 2}
      >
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
  rowMultiline: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  label: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightMedium,
    color: colors.textSecondary,
    flex: 1,
  },
  labelMultiline: {
    flex: 0,
  },
  value: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'right',
  },
  valueMultiline: {
    flex: 0,
    textAlign: 'left',
    lineHeight: 20,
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

  // Banner de éxito
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#DCFCE7',
    borderRadius: 10,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
  },
  successText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: '#166534',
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

  // Badge de estado (PAGADA / DERIVADA_JUSTICIA)
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: 12,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.xxl,
  },
  statusBadgeText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 0.5,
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

// ─── Estilos del modal ────────────────────────────────────────────────────────
const modalStyles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
    maxHeight: '82%',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    marginBottom: spacing.xl,
  },

  // Estados vacío / cargando
  centerState: {
    alignItems: 'center',
    paddingVertical: spacing.huge,
    gap: spacing.lg,
  },
  stateText: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
  },
  linkBtn: {
    paddingVertical: spacing.sm,
  },
  linkBtnText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
  },

  // Lista de métodos
  methodList: {
    maxHeight: 260,
    marginBottom: spacing.lg,
  },
  methodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.md,
    gap: spacing.lg,
  },
  methodRowSelected: {
    borderColor: colors.primaryContainer,
    backgroundColor: 'rgba(15,163,177,0.06)',
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.inputBg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  methodIconSelected: {
    backgroundColor: colors.primaryContainer,
  },
  methodInfo: {
    flex: 1,
    gap: 3,
  },
  methodLabel: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
  },
  methodType: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  // Error
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorLight,
    borderRadius: 10,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    flex: 1,
    fontSize: typography.fontSizeXS,
    color: colors.error,
    fontWeight: typography.fontWeightMedium,
    lineHeight: 18,
  },

  // Confirmar
  confirmBtn: {
    backgroundColor: colors.primaryContainer,
    borderRadius: 12,
    paddingVertical: spacing.xl,
    alignItems: 'center',
    marginBottom: spacing.md,
    shadowColor: colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  confirmBtnDisabled: {
    opacity: 0.45,
    elevation: 0,
    shadowOpacity: 0,
  },
  confirmBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },

  // Cancelar
  cancelBtn: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  cancelBtnText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
  },
});
