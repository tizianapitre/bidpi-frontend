import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { getPenalties } from '../services/penaltyService';
import { colors, spacing, typography } from '../theme';

// ─── Constantes ───────────────────────────────────────────────────────────────

const ESTADO_LABELS = {
  PENDIENTE:         'Pendiente',
  PAGADA:            'Pagada',
  DERIVADA_JUSTICIA: 'Derivada a la Justicia',
};

const TABS = [
  { key: 'activas',  label: 'Activas' },
  { key: 'pagadas',  label: 'Pagadas' },
  { key: 'vencidas', label: 'Vencidas' },
];

const EMPTY_MESSAGES = {
  activas:  'No tenés multas activas',
  pagadas:  'No tenés multas pagadas',
  vencidas: 'No tenés multas vencidas',
};

const RECORDS_LABELS = {
  activas:  'Activas',
  pagadas:  'Pagadas',
  vencidas: 'Vencidas',
};

// ─── Normalización ────────────────────────────────────────────────────────────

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const months = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  const [, m, d] = dateStr.split('-');
  return `${parseInt(d)} ${months[parseInt(m) - 1]}`;
};

const formatAmount = (n) =>
  n != null ? n.toLocaleString('es-AR') : '—';

// ─── Pantalla principal ───────────────────────────────────────────────────────

export default function PenaltiesScreen({ navigation }) {
  const [penalties, setPenalties]   = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasError, setHasError]     = useState(false);
  const [selectedTab, setSelectedTab] = useState('activas');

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

  // Refresca al montar y cada vez que el usuario vuelve desde el detalle
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = () => { setRefreshing(true); load(); };

  // ── Clasificación por estado ────────────────────────────────────────────────
  const activePenalties  = penalties.filter((p) => p.estado === 'PENDIENTE');
  const paidPenalties    = penalties.filter((p) => p.estado === 'PAGADA');
  const expiredPenalties = penalties.filter((p) => p.estado === 'DERIVADA_JUSTICIA');
  const totalPendiente   = activePenalties.reduce((acc, p) => acc + (p.monto ?? 0), 0);

  const displayedPenalties =
    selectedTab === 'activas'  ? activePenalties  :
    selectedTab === 'pagadas'  ? paidPenalties    :
    expiredPenalties;

  const counts = {
    activas:  activePenalties.length,
    pagadas:  paidPenalties.length,
    vencidas: expiredPenalties.length,
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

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
              {activePenalties.length > 0 && (
                <View style={styles.urgentBadge}>
                  <Text style={styles.urgentBadgeText}>Urgente</Text>
                </View>
              )}
              <Text style={styles.summaryCount}>
                {activePenalties.length}{' '}
                {activePenalties.length === 1 ? 'MULTA PENDIENTE' : 'MULTAS PENDIENTES'}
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

        {/* Tabs + Registros */}
        <View style={styles.recordsSection}>
          {/* Tab bar */}
          <TabBar selectedTab={selectedTab} onSelect={setSelectedTab} counts={counts} />

          {/* Encabezado de sección */}
          <View style={styles.recordsHeader}>
            <Text style={styles.recordsLabel}>{RECORDS_LABELS[selectedTab]}</Text>
            {selectedTab === 'activas' && activePenalties.length > 0 && (
              <View style={styles.actionRequired}>
                <View style={styles.actionRequiredDot} />
                <Text style={styles.actionRequiredText}>Acción Requerida</Text>
              </View>
            )}
          </View>

          {/* Contenido */}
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
          ) : displayedPenalties.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <MaterialIcons name="check-circle" size={28} color={colors.primaryContainer} />
              </View>
              <Text style={styles.emptyTitle}>{EMPTY_MESSAGES[selectedTab]}</Text>
            </View>
          ) : (
            <View style={styles.cardList}>
              {displayedPenalties.map((item) => (
                <PenaltyCard
                  key={String(item.id)}
                  item={item}
                  onPay={() =>
                    navigation.navigate('PenaltyDetail', { penaltyId: item.id, penalty: item })
                  }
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

// ─── TabBar ───────────────────────────────────────────────────────────────────

function TabBar({ selectedTab, onSelect, counts }) {
  return (
    <View style={tabStyles.container}>
      {TABS.map(({ key, label }) => {
        const active = selectedTab === key;
        const count  = counts[key];
        return (
          <TouchableOpacity
            key={key}
            style={[tabStyles.tab, active && tabStyles.tabActive]}
            onPress={() => onSelect(key)}
            activeOpacity={0.75}
          >
            <Text style={[tabStyles.label, active && tabStyles.labelActive]}>
              {label}
            </Text>
            {count > 0 && (
              <View style={[tabStyles.badge, active && tabStyles.badgeActive]}>
                <Text style={[tabStyles.badgeText, active && tabStyles.badgeTextActive]}>
                  {count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ─── PenaltyCard ──────────────────────────────────────────────────────────────

function PenaltyCard({ item, onPay, onDetail }) {
  const estado      = String(item.estado ?? '').toUpperCase();
  const isPending   = estado === 'PENDIENTE';
  const isDerived   = estado === 'DERIVADA_JUSTICIA';
  const estadoLabel = ESTADO_LABELS[estado] ?? item.estado ?? '—';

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
              style={cardStyles.payBtn}
              onPress={onPay}
              activeOpacity={0.85}
            >
              <Text style={cardStyles.payBtnText}>Pagar Ahora</Text>
            </TouchableOpacity>
          )}
          {!isPending && (
            <View style={[cardStyles.paidBadge, isDerived && cardStyles.derivedBadge]}>
              <Text style={[cardStyles.paidBadgeText, isDerived && cardStyles.derivedBadgeText]}>
                {estadoLabel}
              </Text>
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

// ─── Estilos del TabBar ───────────────────────────────────────────────────────

const tabStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.inputBg,
    borderRadius: 14,
    padding: 4,
    marginBottom: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: 11,
  },
  tabActive: {
    backgroundColor: colors.primaryContainer,
    shadowColor: colors.primaryContainer,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
    letterSpacing: 0.2,
  },
  labelActive: {
    color: '#fff',
    fontWeight: typography.fontWeightExtraBold,
  },
  badge: {
    backgroundColor: colors.border,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  badgeText: {
    fontSize: 9,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textMuted,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  badgeTextActive: {
    color: '#fff',
  },
});

// ─── Estilos de la card ───────────────────────────────────────────────────────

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
  derivedBadge: {
    backgroundColor: '#FEE2E2',
  },
  derivedBadgeText: {
    color: '#991B1B',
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

// ─── Estilos principales ──────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { paddingBottom: spacing.huge },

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
