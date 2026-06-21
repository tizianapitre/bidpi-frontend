import { MaterialIcons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BackHeader from '../components/BackHeader';
import BottomNavBar from '../components/BottomNavBar';
import { API_BASE_URL } from '../config';
import { getPurchase } from '../services/purchaseService';
import { colors, radii, shadows, spacing, typography } from '../theme';

const imageUrl = (path) => {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
};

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

export default function PurchaseDetailScreen({ navigation, route }) {
  const purchaseId = route.params?.purchaseId;
  const preloaded = route.params?.purchase;
  const [purchase, setPurchase] = useState(preloaded || null);
  const [loading, setLoading] = useState(!preloaded);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadData = useCallback(async ({ showLoader = false } = {}) => {
    if (!purchaseId) {
      setError('No se encontro la compra');
      setLoading(false);
      return;
    }
    try {
      if (showLoader) setLoading(true);
      setError(null);
      const data = await getPurchase(purchaseId);
      setPurchase(data);
    } catch (requestError) {
      setError(requestError?.message || 'No se pudo cargar el detalle de la compra');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [purchaseId]);

  useEffect(() => {
    loadData({ showLoader: !preloaded });
  }, [loadData, preloaded]);

  const cover = useMemo(() => imageUrl(purchase?.imagenes?.[0]), [purchase]);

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
          {error && (
            <View style={styles.errorBox}>
              <MaterialIcons name="error-outline" size={18} color={colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.hero}>
            {cover ? (
              <Image source={{ uri: cover }} style={styles.heroImage} resizeMode="cover" />
            ) : (
              <View style={styles.heroPlaceholder}>
                <MaterialIcons name="image-not-supported" size={42} color={colors.textMuted} />
              </View>
            )}
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.kicker}>Compra #{purchase?.compraId}</Text>
            <Text style={styles.title}>{purchase?.nombreItem || 'Compra'}</Text>
            <Text style={styles.subtitle}>
              Subasta #{purchase?.subastaId} - {formatCategory(purchase?.categoria)}
            </Text>
          </View>

          <InfoCard title="Seguro asignado" icon="verified-user">
            <DetailRow label="Seguro" value={purchase?.seguro || 'Sin seguro asignado'} />
            <DetailRow label="Estado" value={purchase?.seguroVigente ? 'Vigente' : 'No vigente'} success={purchase?.seguroVigente} />
          </InfoCard>

          <InfoCard title="Detalle de pago" icon="payments">
            <DetailRow label="Importe ganador" value={formatMoney(purchase?.importe)} />
            <DetailRow label="Comision" value={formatMoney(purchase?.comision)} />
            <DetailRow label="Envio" value={formatMoney(purchase?.costoEnvio)} />
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{formatMoney(purchase?.total)}</Text>
            </View>
            <DetailRow label="Estado de pago" value={purchase?.estadoPago || '--'} success={purchase?.estadoPago === 'PAGADA'} />
            <DetailRow label="Fecha de compra" value={formatDate(purchase?.fechaCompra)} />
            <DetailRow label="Fecha de pago" value={formatDate(purchase?.fechaPago)} />
          </InfoCard>

          <InfoCard title="Entrega y factura" icon="receipt-long">
            <DetailRow label="Direccion de envio" value={purchase?.direccionEnvio || 'Sin direccion asignada'} />
            <DetailRow label="Factura" value={purchase?.facturaNumero || 'Sin factura'} />
            <DetailRow label="Fecha factura" value={formatDate(purchase?.facturaFecha)} />
            <DetailRow label="Ubicacion subasta" value={purchase?.ubicacionSubasta || '--'} />
          </InfoCard>

          {purchase?.descripcion ? (
            <InfoCard title="Producto" icon="inventory-2">
              <Text style={styles.description}>{purchase.descripcion}</Text>
            </InfoCard>
          ) : null}
        </ScrollView>
      )}

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

function InfoCard({ title, icon, children }) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <MaterialIcons name={icon} size={18} color={colors.primaryContainer} />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

function DetailRow({ label, value, success }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailValue, success && styles.detailValueSuccess]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { paddingBottom: spacing.huge },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    margin: spacing.xxl,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.errorLight,
    borderWidth: 1,
    borderColor: colors.errorBorder,
  },
  errorText: { flex: 1, color: colors.error, fontSize: typography.fontSizeSM },
  hero: {
    height: 220,
    margin: spacing.xxl,
    marginBottom: spacing.lg,
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.surfaceContainer,
    ...shadows.md,
  },
  heroImage: { width: '100%', height: '100%' },
  heroPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleBlock: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.lg,
  },
  kicker: {
    fontSize: 10,
    color: colors.primaryContainer,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    marginTop: 3,
    fontSize: typography.fontSize2XL,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  subtitle: {
    marginTop: 3,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    fontWeight: typography.fontWeightMedium,
  },
  card: {
    marginHorizontal: spacing.xxl,
    marginBottom: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardTitle: {
    fontSize: typography.fontSizeMD,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailLabel: {
    flex: 1,
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightBold,
    textTransform: 'uppercase',
  },
  detailValue: {
    flex: 1.2,
    fontSize: typography.fontSizeSM,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
    textAlign: 'right',
  },
  detailValueSuccess: { color: '#246D00' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalLabel: {
    fontSize: typography.fontSizeSM,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
  },
  totalValue: {
    fontSize: typography.fontSizeXL,
    color: colors.primaryContainer,
    fontWeight: typography.fontWeightExtraBold,
  },
  description: {
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
