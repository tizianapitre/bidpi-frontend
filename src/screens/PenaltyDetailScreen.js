import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import { colors, spacing, typography } from '../theme';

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
// raw puede ser:
//   a) item ya normalizado de PenaltiesScreen (tiene: tipo, monto, fecha, referencia, compraId)
//   b) objeto crudo del backend (tiene: importe, motivo, fechaCreacion, compraId, estado)
const normalizePenalty = (raw) => ({
  id:         raw?.id         ?? null,
  importe:    raw?.importe    != null ? Number(raw.importe)
            : raw?.monto      != null ? Number(raw.monto)
            : null,
  motivo:     raw?.motivo     ?? raw?.descripcion ?? raw?.tipo ?? null,
  fecha:      raw?.fechaCreacion
                ? String(raw.fechaCreacion).split('T')[0]
                : raw?.fecha  ?? null,
  referencia: raw?.referencia
            ?? (raw?.compraId != null ? `Compra #${raw.compraId}` : null)
            ?? null,
  estado:     raw?.estado     ? String(raw.estado).toUpperCase() : null,
});

// ─── Componente ───────────────────────────────────────────────────────────────
export default function PenaltyDetailScreen({ navigation, route }) {
  const penalty = normalizePenalty(route.params?.penalty ?? null);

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
              <InfoRow label="Estado" value={penalty.estado} />
            </>
          )}
        </View>

        {/* Botón de pago deshabilitado */}
        <View style={styles.ctaSection}>
          <View style={[styles.ctaWrapper, { shadowOpacity: 0, elevation: 0 }]}>
            <LinearGradient
              colors={['#B0BEC5', '#CFD8DC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.ctaBtn}
            >
              <Text style={[styles.ctaBtnText, { color: 'rgba(255,255,255,0.7)' }]}>
                PAGO PRÓXIMAMENTE
              </Text>
            </LinearGradient>
          </View>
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
