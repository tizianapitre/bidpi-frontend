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
import {
  acceptSaleConditions,
  listSaleRequests,
  rejectSaleConditions,
} from '../services/saleRequestService';
import { colors, spacing, typography } from '../theme';

const STATUS_META = {
  PENDIENTE: {
    label: 'Pendiente',
    description: 'La empresa revisara si el bien puede avanzar a inspeccion.',
    color: '#6D797B',
  },
  ENVIO_SOLICITADO: {
    label: 'Enviar a inspeccion',
    description: 'Tenes que enviar el bien a la direccion indicada.',
    color: '#0FA3B1',
  },
  INSPECCION_ACEPTADA: {
    label: 'Condiciones listas',
    description: 'Revisa precio base, comision, deposito y seguro.',
    color: '#5948CE',
  },
  CONDICIONES_ACEPTADAS: {
    label: 'Condiciones aceptadas',
    description: 'La empresa puede asignar el producto a una subasta.',
    color: '#267200',
  },
  ASIGNADA_SUBASTA: {
    label: 'Asignada a subasta',
    description: 'El producto ya fue incluido en catalogo/subasta.',
    color: '#0A7C86',
  },
  RECHAZADA: {
    label: 'Rechazada',
    description: 'La empresa no acepto el bien. Revisa el motivo y costos.',
    color: '#BA1A1A',
  },
  CANCELADA: {
    label: 'Cancelada',
    description: 'Las condiciones fueron rechazadas por el cliente.',
    color: '#BA1A1A',
  },
};

const money = (value) => {
  if (value === null || value === undefined) return '-';
  return `$ ${Number(value).toLocaleString('es-AR')}`;
};

export default function SaleRequestsScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    try {
      const result = await listSaleRequests();
      setItems(result);
    } catch (err) {
      Alert.alert('No se pudieron cargar', err?.message || 'Intenta nuevamente.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = () => {
    setRefreshing(true);
    load(false);
  };

  const confirmAccept = (item) => {
    Alert.alert(
      'Aceptar condiciones',
      'Vas a aceptar el precio base, la comision y los costos informados para este bien.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Aceptar', onPress: () => updateConditions(item.id, true) },
      ]
    );
  };

  const confirmReject = (item) => {
    Alert.alert(
      'Rechazar condiciones',
      'La solicitud se cancelara y se procedera a la devolucion con cargo si corresponde.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Rechazar', style: 'destructive', onPress: () => updateConditions(item.id, false) },
      ]
    );
  };

  const updateConditions = async (id, accepted) => {
    setUpdatingId(id);
    try {
      if (accepted) await acceptSaleConditions(id);
      else await rejectSaleConditions(id);
      await load(false);
    } catch (err) {
      Alert.alert('No se pudo actualizar', err?.message || 'Intenta nuevamente.');
    } finally {
      setUpdatingId(null);
    }
  };

  const DetailRow = ({ label, value }) => {
    if (value === null || value === undefined || value === '') return null;
    return (
      <View style={styles.detailRow}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    );
  };

  const renderCard = (item) => {
    const meta = STATUS_META[item.estado] || STATUS_META.PENDIENTE;
    const canReviewConditions = item.estado === 'INSPECCION_ACEPTADA';
    const updating = updatingId === item.id;

    return (
      <View key={item.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleBlock}>
            <Text style={styles.itemTitle}>{item.nombreItem}</Text>
            <Text style={styles.itemDescription} numberOfLines={2}>{item.descripcion}</Text>
          </View>
          <View style={[styles.statusPill, { backgroundColor: `${meta.color}18` }]}>
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
        </View>

        <View style={styles.timeline}>
          {['PENDIENTE', 'ENVIO_SOLICITADO', 'INSPECCION_ACEPTADA', 'CONDICIONES_ACEPTADAS', 'ASIGNADA_SUBASTA'].map((status) => {
            const active = item.estado === status;
            const done = statusIndex(item.estado) >= statusIndex(status);
            return <View key={status} style={[styles.timelineDot, done && styles.timelineDotDone, active && styles.timelineDotActive]} />;
          })}
        </View>

        <Text style={styles.statusDescription}>{meta.description}</Text>

        <View style={styles.detailsBox}>
          <DetailRow label="Direccion inspeccion" value={item.direccionEnvioInspeccion} />
          <DetailRow label="Costo envio" value={item.costoEnvioInspeccion !== null ? money(item.costoEnvioInspeccion) : null} />
          <DetailRow label="Precio base" value={item.precioBaseAprobado !== null ? money(item.precioBaseAprobado) : null} />
          <DetailRow label="Comision" value={item.comisionAprobada !== null ? money(item.comisionAprobada) : null} />
          <DetailRow label="Deposito" value={item.ubicacionDeposito} />
          <DetailRow label="Seguro" value={item.seguro} />
          <DetailRow label="Subasta" value={item.subasta ? `#${item.subasta}` : null} />
          <DetailRow label="Item catalogo" value={item.itemCatalogo ? `#${item.itemCatalogo}` : null} />
          <DetailRow label="Costo devolucion" value={item.costoDevolucion !== null ? money(item.costoDevolucion) : null} />
          <DetailRow label="Motivo" value={item.motivoRechazo} />
        </View>

        {canReviewConditions ? (
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.conditionBtn, styles.rejectBtn]}
              onPress={() => confirmReject(item)}
              disabled={updating}
              activeOpacity={0.8}
            >
              <Text style={styles.rejectBtnText}>Rechazar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.conditionBtn, styles.acceptBtn]}
              onPress={() => confirmAccept(item)}
              disabled={updating}
              activeOpacity={0.8}
            >
              {updating ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.acceptBtnText}>Aceptar condiciones</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={25} color={colors.primaryContainer} />
        </TouchableOpacity>
        <Text style={styles.logo}>bidpi</Text>
        <Text style={styles.headerTitle}>Mis solicitudes</Text>
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primaryContainer} />
          <Text style={styles.loadingText}>Cargando solicitudes...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scroll}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            style={styles.newRequestBtn}
            onPress={() => navigation.navigate('SaleRequestCreate')}
            activeOpacity={0.85}
          >
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text style={styles.newRequestText}>Nueva solicitud</Text>
          </TouchableOpacity>

          {items.length === 0 ? (
            <View style={styles.emptyBox}>
              <MaterialIcons name="inventory-2" size={36} color={colors.primaryContainer} />
              <Text style={styles.emptyTitle}>Todavia no tenes solicitudes</Text>
              <Text style={styles.emptyText}>Carga un articulo para que bidpi lo revise.</Text>
            </View>
          ) : (
            items.map(renderCard)
          )}
        </ScrollView>
      )}

      <BottomNavBar navigation={navigation} activeTab="perfil" />
    </SafeAreaView>
  );
}

const statusIndex = (status) => {
  const order = ['PENDIENTE', 'ENVIO_SOLICITADO', 'INSPECCION_ACEPTADA', 'CONDICIONES_ACEPTADAS', 'ASIGNADA_SUBASTA'];
  const index = order.indexOf(status);
  return index === -1 ? -1 : index;
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xxl,
    backgroundColor: colors.background,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 22,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.primaryContainer,
    letterSpacing: -0.5,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.fontSizeXL,
    fontWeight: typography.fontWeightExtraBold,
    color: colors.textPrimary,
    marginRight: 50,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  loadingText: {
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
  },
  scroll: {
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
    gap: spacing.lg,
  },
  newRequestBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  newRequestText: {
    color: '#fff',
    fontWeight: typography.fontWeightExtraBold,
    fontSize: typography.fontSizeSM,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  emptyBox: {
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: spacing.xxxl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    marginTop: spacing.md,
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
    fontSize: typography.fontSizeMD,
  },
  emptyText: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: typography.fontSizeSM,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(225,227,228,0.8)',
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cardTitleBlock: { flex: 1 },
  itemTitle: {
    color: colors.textPrimary,
    fontWeight: typography.fontWeightExtraBold,
    fontSize: typography.fontSizeMD,
    marginBottom: 3,
  },
  itemDescription: {
    color: colors.textMuted,
    fontSize: typography.fontSizeXS,
    lineHeight: 17,
  },
  statusPill: {
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: typography.fontWeightExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  timeline: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  timelineDot: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    backgroundColor: '#E8EEEE',
  },
  timelineDotDone: {
    backgroundColor: 'rgba(15,163,177,0.35)',
  },
  timelineDotActive: {
    backgroundColor: colors.primaryContainer,
  },
  statusDescription: {
    color: colors.textSecondary,
    fontSize: typography.fontSizeSM,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  detailsBox: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(225,227,228,0.7)',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(225,227,228,0.45)',
  },
  detailLabel: {
    color: colors.textMuted,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailValue: {
    flex: 1,
    textAlign: 'right',
    color: colors.textPrimary,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightSemiBold,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  conditionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  rejectBtn: {
    backgroundColor: colors.errorLight,
  },
  acceptBtn: {
    backgroundColor: colors.primaryContainer,
  },
  rejectBtnText: {
    color: colors.error,
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
  },
  acceptBtnText: {
    color: '#fff',
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightExtraBold,
  },
});
