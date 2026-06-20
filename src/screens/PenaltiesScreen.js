import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BottomNavBar from '../components/BottomNavBar';
import { useAuth } from '../context/AuthContext';
import { getPenalties } from '../services/penaltyService';
import { colors, spacing, typography } from '../theme';

// Convierte un objeto del backend (PenaltyResponse) al formato interno que usa PenaltyCard.
const normalizeApiPenalty = (raw) => ({
  id:          raw.id,
  tipo:        raw.motivo ?? 'Sin motivo',
  referencia:  raw.compraId != null ? `Compra #${raw.compraId}` : null,
  monto:       raw.importe != null ? Number(raw.importe) : null,
  estado:      typeof raw.estado === 'string' ? raw.estado.toUpperCase() : 'PENDIENTE',
  fecha:       raw.fechaCreacion ? String(raw.fechaCreacion).split('T')[0] : null,
  descripcion: raw.motivo ?? 'Sin motivo',
  compraId:    raw.compraId ?? null,
});

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const [, m, d] = dateStr.split('-');
  return `${parseInt(d)} ${months[parseInt(m) - 1]}`;
};

const formatAmount = (n) =>
  n != null ? n.toLocaleString('es-AR') : '—';

export default function PenaltiesScreen({ navigation }) {
  const { user } = useAuth();
  const [penalties, setPenalties]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError]     = useState(false);

  const inicial = (user?.nombre ?? 'U').charAt(0).toUpperCase();

  const load = useCallback(async () => {
    try {
      setHasError(false);
      const data = await getPenalties();
      const list = Array.isArray(data) ? data : (data?.content ?? []);
      setPenalties(list.map(normalizeApiPenalty));
    } catch {
      setHasError(true);
      setPenalties([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, []);

  const onRefresh = () => { setRefreshing(true); load(); };

  const handlePay = () => {
    Alert.alert(
      'Pago de multas',
      'El pago de multas estará disponible próximamente.',
      [{ text: 'Entendido', style: 'cancel' }]
    );
  };

  const pendientes = penalties.filter((p) => String(p.estado).toUpperCase() === 'PENDIENTE');
  const totalPendiente = pendientes.reduce((acc, p) => acc + (p.monto ?? 0), 0);

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <View style={styles.topLeft}>
          <View style={styles.avatarSmall}>
            <Text style={styles.avatarSmallText}>{inicial}</Text>
          </View>
          <Text style={styles.topTitle}>Finanzas</Text>
        </View>
        <TouchableOpacity style={styles.topBtn} activeOpacity={0.7}>
          <MaterialIcons name="receipt-long" size={22} color={colors.textMuted} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primaryContainer}
          />
        }
      >
        {/* Cabecera */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionEyebrow}>Resumen de Cuenta</Text>
          <Text style={styles.sectionTitle}>Multas</Text>

          {/* Widget resumen */}
          <View style={styles.summaryWidget}>
            <View style={styles.summaryLeft}>
              <Text style={styles.summaryLabel}>Total Pendiente</Text>
              <View style={styles.summaryAmountRow}>
                <Text style={styles.summaryCurrency}>$</Text>
                <Text style={styles.summaryAmount}>{formatAmount(totalPendiente)}</Text>
              </View>
            </View>
            <View style={styles.summaryRight}>
              {pendientes.length > 0 && (
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentBadgeText}>Urgente</Text>
                </View>
              )}
              <Text style={styles.summaryCount}>
                {pendientes.length} {pendientes.length === 1 ? 'MULTA PENDIENTE' : 'MULTAS PENDIENTES'}
              </Text>
            </View>
          </View>
        </View>

        {/* Banner error */}
        {hasError && (
          <View style={styles.offlineBanner}>
            <MaterialIcons name="wifi-off" size={14} color="#92400E" style={{ marginRight: 6 }} />
            <Text style={styles.offlineText}>No se pudo cargar. Deslizá para reintentar.</Text>
          </View>
        )}

        {/* Registros */}
        <View style={styles.recordsSection}>
          <View style={styles.recordsHeader}>
            <Text style={styles.recordsLabel}>Registros Activos</Text>
            {pendientes.length > 0 && (
              <View style={styles.actionRequired}>
                <View style={styles.actionRequiredDot} />
                <Text style={styles.actionRequiredText}>Acción Requerida</Text>
              </View>
            )}
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color={colors.primaryContainer}
              style={{ marginTop: spacing.huge }}
            />
          ) : hasError ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="wifi-off" size={28} color={colors.error} />
              </View>
              <Text style={styles.emptyTitle}>No se pudo cargar</Text>
              <Text style={styles.emptySubtitle}>Verificá tu conexión y deslizá para reintentar.</Text>
            </View>
          ) : penalties.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="check-circle" size={28} color={colors.primaryContainer} />
              </View>
              <Text style={styles.emptyTitle}>Sin multas pendientes</Text>
              <Text style={styles.emptySubtitle}>Tu cuenta está al día.</Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {penalties.map((item) => (
                <PenaltyCard
                  key={String(item.id)}
                  item={item}
                  paying={false}
                  onPay={handlePay}
                  onDetail={() =>
                    navigation.navigate('PenaltyDetail', { penaltyId: item.id, penalty: item })
                  }
                />
              ))}
            </View>
          )}

          {/* Info aviso */}
          <View style={styles.infoBox}>
            <View style={styles.infoIconCircle}>
              <MaterialIcons name="info-outline" size={20} color={colors.textMuted} />
            </View>
            <Text style={styles.infoText}>
              Las multas impagas pueden restringir su capacidad para participar en subastas.
            </Text>
          </View>
        </View>
      </ScrollView>

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

function PenaltyCard({ item, paying, onPay, onDetail }) {
  const isPending = String(item.estado).toUpperCase() === 'PENDIENTE';
  const estadoLabel = item.estado
    ? item.estado.charAt(0).toUpperCase() + item.estado.slice(1).toLowerCase()
    : '—';

  return (
    <View style={cardStyles.card}>
      {/* Cuerpo */}
      <View style={cardStyles.body}>
        <View style={cardStyles.topRow}>
          <View style={cardStyles.iconCircle}>
            <MaterialIcons
              name="warning"
              size={20}
              color={isPending ? colors.error : colors.textMuted}
            />
          </View>
          <View style={cardStyles.info}>
            <Text style={cardStyles.tipo} numberOfLines={2}>{item.tipo}</Text>
            <Text style={cardStyles.ref}>
              ID: {item.id}{item.referencia ? ` • ${item.referencia}` : ''}
            </Text>
          </View>
        </View>

        <View style={cardStyles.bottomRow}>
          <View>
            <Text style={cardStyles.montoLabel}>Monto Final</Text>
            {item.monto != null ? (
              <Text style={cardStyles.monto}>${item.monto.toLocaleString('es-AR')}</Text>
            ) : (
              <Text style={cardStyles.monto}>—</Text>
            )}
          </View>
          {isPending && (
            <TouchableOpacity
              style={[cardStyles.payBtn, paying && cardStyles.payBtnDisabled]}
              onPress={onPay}
              disabled={paying}
              activeOpacity={0.85}
            >
              {paying ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={cardStyles.payBtnText}>Pagar Ahora</Text>
              )}
            </TouchableOpacity>
          )}
          {!isPending && (
            <View style={cardStyles.paidBadge}>
              <Text style={cardStyles.paidBadgeText}>{estadoLabel}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Footer */}
      <View style={cardStyles.footer}>
        <View style={cardStyles.footerDate}>
          <MaterialIcons name="calendar-today" size={13} color={colors.textMuted} />
          <Text style={cardStyles.footerDateText}>{formatDate(item.fecha)}</Text>
        </View>
        <TouchableOpacity style={cardStyles.detailLink} onPress={onDetail} activeOpacity={0.7}>
          <Text style={cardStyles.detailLinkText}>Ver Detalles</Text>
          <MaterialIcons name="arrow-forward" size={14} color={colors.primaryContainer} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// Estilos de la card como objeto separado para claridad
const cardStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.inputBg,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  body: {
    padding: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'flex-start',
    marginBottom: spacing.xl,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
    flexShrink: 0,
  },
  info: { flex: 1 },
  tipo: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    lineHeight: 20,
    marginBottom: 4,
  },
  ref: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  montoLabel: {
    fontSize: 9,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  monto: {
    fontSize: 24,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  payBtn: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
    borderRadius: 12,
    minWidth: 110,
    alignItems: 'center',
    shadowColor: colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  payBtnDisabled: { opacity: 0.6 },
  payBtnText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  paidBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: 8,
  },
  paidBadgeText: {
    fontSize: 11,
    fontWeight: typography.fontWeightExtraBold,
    color: '#166534',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  footerDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerDateText: {
    fontSize: 11,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
  },
  detailLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailLinkText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.huge },

  // Top bar
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    backgroundColor: 'rgba(248,249,250,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarSmallText: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
  },
  topTitle: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
  },
  topBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Cabecera
  sectionHeader: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
  },
  sectionEyebrow: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginBottom: spacing.xl,
  },

  // Widget resumen
  summaryWidget: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: spacing.xxl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(226,232,240,0.5)',
  },
  summaryLeft: { gap: 4 },
  summaryLabel: {
    fontSize: 12,
    fontWeight: typography.fontWeightMedium,
    color: colors.textMuted,
  },
  summaryAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  summaryCurrency: {
    fontSize: 22,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
  },
  summaryAmount: {
    fontSize: 36,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  summaryRight: {
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  urgentBadge: {
    backgroundColor: colors.errorLight,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: 8,
  },
  urgentBadgeText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.error,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  summaryCount: {
    fontSize: 10,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },

  // Offline banner
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  offlineText: { fontSize: typography.fontSizeXS, color: '#92400E' },

  // Registros
  recordsSection: {
    paddingHorizontal: spacing.xxl,
  },
  recordsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  recordsLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  actionRequired: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionRequiredDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.error,
  },
  actionRequiredText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.error,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },

  cardList: { gap: spacing.lg },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.huge,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(15,163,177,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },

  // Info aviso
  infoBox: {
    alignItems: 'center',
    paddingTop: spacing.huge,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.xxl,
  },
  infoIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  infoText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
});
