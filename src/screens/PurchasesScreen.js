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
import { listPurchases } from '../services/purchaseService';
import { colors, radii, shadows, spacing, typography } from '../theme';

const formatMoney = (value) => {
  if (value === null || value === undefined) return '$ --';
  const number = Number(value);
  if (Number.isNaN(number)) return `$ ${value}`;
  return `$ ${number.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatDate = (value) => {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleDateString('es-AR');
};

const formatCategory = (value) => {
  if (!value) return 'Categoria';
  return value.charAt(0).toUpperCase() + value.slice(1);
};

export default function PurchasesScreen({ navigation }) {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await listPurchases();
      setPurchases(Array.isArray(data) ? data : []);
    } catch (requestError) {
      setError(requestError?.message || 'No se pudieron cargar tus compras');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const refresh = () => {
    setRefreshing(true);
    loadData();
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <BackHeader onBack={() => navigation.goBack()} />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primaryContainer} />
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Mis Compras</Text>
            <Text style={styles.subtitle}>Productos ganados y seguros asociados</Text>
          </View>

          {error ? (
            <View style={styles.offlineState}>
              <MaterialIcons name="wifi-off" size={36} color={colors.textMuted} />
              <Text style={styles.offlineTitle}>Sin conexión</Text>
              <Text style={styles.offlineMessage}>Verificá tu conexión y deslizá para reintentar.</Text>
            </View>
          ) : purchases.length === 0 ? (
            <View style={styles.emptyState}>
              <MaterialIcons name="shopping-bag" size={36} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>Todavia no tenes compras</Text>
              <Text style={styles.emptyMessage}>Cuando ganes un item, la compra va a aparecer aca.</Text>
            </View>
          ) : (
            <View style={styles.list}>
              {purchases.map((purchase) => (
                <PurchaseCard
                  key={purchase.compraId}
                  purchase={purchase}
                  onPress={() => navigation.navigate('PurchaseDetail', { purchaseId: purchase.compraId, purchase })}
                />
              ))}
            </View>
          )}
        </ScrollView>
      )}

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

function PurchaseCard({ purchase, onPress }) {
  const paid = purchase.estadoPago === 'PAGADA';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.84}>
      <View style={styles.cardTop}>
        <View style={styles.iconBox}>
          <MaterialIcons name="shopping-bag" size={24} color={colors.primaryContainer} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={1}>{purchase.nombreItem || `Compra #${purchase.compraId}`}</Text>
          <Text style={styles.cardSubtitle}>
            Subasta #{purchase.subastaId} - {formatCategory(purchase.categoria)}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} color={colors.textMuted} />
      </View>

      <View style={styles.metaRow}>
        <Meta label="Fecha" value={formatDate(purchase.fechaCompra)} />
        <Meta label="Estado" value={purchase.estadoPago || '--'} tone={paid ? 'success' : 'default'} />
        <Meta label="Total" value={formatMoney(purchase.total)} />
      </View>

      <View style={styles.insurancePill}>
        <MaterialIcons name="verified-user" size={14} color={purchase.seguroVigente ? '#246D00' : colors.textMuted} />
        <Text style={styles.insuranceText}>
          {purchase.seguro || 'Sin seguro asignado'} {purchase.seguroVigente ? 'vigente' : 'no vigente'}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

function Meta({ label, value, tone }) {
  return (
    <View style={styles.metaItem}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={[styles.metaValue, tone === 'success' && styles.metaValueSuccess]} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: spacing.huge },
  titleBlock: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    backgroundColor: colors.white,
  },
  title: {
    fontSize: typography.fontSize2XL,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  subtitle: {
    marginTop: 3,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
  },
  offlineState: {
    margin: spacing.xxl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.md,
  },
  offlineTitle: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  offlineMessage: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
    textAlign: 'center',
  },
  list: {
    gap: spacing.md,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xl,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: 'rgba(15,163,177,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  cardTitle: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    marginTop: 2,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
  },
  metaRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  metaItem: { flex: 1 },
  metaLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontWeight: typography.fontWeightBold,
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  metaValue: {
    fontSize: typography.fontSizeSM,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  metaValueSuccess: { color: '#246D00' },
  insurancePill: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    backgroundColor: 'rgba(36,109,0,0.1)',
  },
  insuranceText: {
    fontSize: typography.fontSizeXS,
    color: '#246D00',
    fontWeight: typography.fontWeightExtraBold,
  },
  emptyState: {
    margin: spacing.xxl,
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: spacing.md,
    fontSize: typography.fontSizeMD,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  emptyMessage: {
    marginTop: spacing.xs,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
