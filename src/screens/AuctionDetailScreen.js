import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Button from '../components/Button';
import { getAuction } from '../services/auctionService';
import { colors, radii, shadows, spacing, typography } from '../theme';

const STATUS_COLORS = {
  abierta: colors.statusAbierta,
  programada: colors.statusProgramada,
  cerrada: colors.statusCerrada,
};
const STATUS_LABELS = {
  abierta: 'En vivo',
  programada: 'Próxima',
  cerrada: 'Finalizada',
};

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value ?? '—'}</Text>
    </View>
  );
}

export default function AuctionDetailScreen({ navigation, route }) {
  const { auctionId, auction: preloaded } = route.params;
  const [auction, setAuction] = useState(preloaded || null);
  const [loading, setLoading] = useState(!preloaded);

  useEffect(() => {
    if (!preloaded) {
      getAuction(auctionId)
        .then(setAuction)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [auctionId]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!auction) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>No se pudo cargar la subasta</Text>
        <Button title="Volver" variant="outline" onPress={() => navigation.goBack()} style={{ marginTop: spacing.lg, width: 140 }} />
      </View>
    );
  }

  const statusColor = STATUS_COLORS[auction.estado] || colors.statusCerrada;
  const statusLabel = STATUS_LABELS[auction.estado] || auction.estado;
  const isLive = auction.estado === 'abierta';

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={[styles.hero, { backgroundColor: statusColor + '18' }]}>
          <View style={[styles.badge, { backgroundColor: statusColor }]}>
            <Text style={styles.badgeText}>{statusLabel}</Text>
          </View>
          <Text style={styles.heroTitle}>Subasta #{auction.id}</Text>
          <Text style={styles.heroSub}>{auction.ubicacion || 'Ubicación no especificada'}</Text>
          {isLive && (
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Subasta en curso</Text>
            </View>
          )}
        </View>

        {/* Detalles principales */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Información general</Text>
          <InfoRow label="Fecha" value={auction.fecha} />
          <InfoRow label="Hora de inicio" value={auction.hora?.slice(0, 5)} />
          <InfoRow label="Categoría" value={auction.categoria?.charAt(0).toUpperCase() + auction.categoria?.slice(1)} />
          <InfoRow label="Moneda" value={auction.moneda} />
          <InfoRow label="Capacidad" value={auction.capacidadAsistentes ? `${auction.capacidadAsistentes} personas` : null} />
          {auction.tieneDeposito !== undefined && (
            <InfoRow label="Tiene depósito" value={auction.tieneDeposito ? 'Sí' : 'No'} />
          )}
          {auction.seguridadPropia !== undefined && (
            <InfoRow label="Seguridad propia" value={auction.seguridadPropia ? 'Sí' : 'No'} />
          )}
        </View>

        {/* Subastador */}
        {auction.subastador && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Subastador</Text>
            <View style={styles.auctioneerRow}>
              <View style={styles.auctioneerAvatar}>
                <Text style={styles.auctioneerInitial}>
                  {auction.subastador.nombre?.[0] ?? 'S'}
                </Text>
              </View>
              <View>
                <Text style={styles.auctioneerName}>{auction.subastador.nombre}</Text>
                {auction.subastador.matricula && (
                  <Text style={styles.auctioneerMat}>Mat. {auction.subastador.matricula}</Text>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Acciones */}
        <View style={styles.actions}>
          <Button
            title="Ver catálogo"
            onPress={() => navigation.navigate('Catalog', { auctionId: auction.id })}
            style={styles.actionBtn}
          />
          {isLive && (
            <Button
              title="Participar en subasta"
              variant="outline"
              onPress={() => navigation.navigate('CurrentItem', { auctionId: auction.id })}
              style={styles.actionBtn}
            />
          )}
        </View>
      </ScrollView>

      {/* Botón flotante "Pujar" solo si está en vivo */}
      {isLive && (
        <View style={styles.fabWrapper}>
          <TouchableOpacity
            style={styles.fab}
            onPress={() => navigation.navigate('CurrentItem', { auctionId: auction.id })}
          >
            <Text style={styles.fabText}>Ir a pujar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  container: { paddingBottom: spacing.huge + 60 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  errorText: { fontSize: typography.fontSizeMD, color: colors.textSecondary },

  hero: {
    padding: spacing.xxl,
    paddingTop: spacing.xxxl,
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  badge: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    marginBottom: spacing.md,
  },
  badgeText: { color: colors.white, fontSize: typography.fontSizeXS, fontWeight: typography.fontWeightBold },
  heroTitle: { fontSize: typography.fontSize3XL, fontWeight: typography.fontWeightBold, color: colors.textPrimary },
  heroSub: { fontSize: typography.fontSizeSM, color: colors.textSecondary, marginTop: spacing.sm },
  liveIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.statusAbierta, marginRight: spacing.xs },
  liveText: { fontSize: typography.fontSizeSM, color: colors.statusAbierta, fontWeight: typography.fontWeightSemiBold },

  card: {
    backgroundColor: colors.white,
    margin: spacing.lg,
    marginBottom: 0,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...shadows.sm,
  },
  sectionTitle: {
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border + '60',
  },
  infoLabel: { fontSize: typography.fontSizeSM, color: colors.textSecondary },
  infoValue: { fontSize: typography.fontSizeSM, fontWeight: typography.fontWeightSemiBold, color: colors.textPrimary },

  auctioneerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  auctioneerAvatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: colors.primary + '25',
    alignItems: 'center', justifyContent: 'center',
  },
  auctioneerInitial: { fontSize: typography.fontSizeLG, fontWeight: typography.fontWeightBold, color: colors.primary },
  auctioneerName: { fontSize: typography.fontSizeMD, fontWeight: typography.fontWeightSemiBold, color: colors.textPrimary },
  auctioneerMat: { fontSize: typography.fontSizeXS, color: colors.textMuted },

  actions: { padding: spacing.lg, gap: spacing.md },
  actionBtn: {},

  fabWrapper: {
    position: 'absolute',
    bottom: spacing.xxl,
    left: spacing.xxl,
    right: spacing.xxl,
  },
  fab: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  fabText: {
    color: colors.white,
    fontSize: typography.fontSizeMD,
    fontWeight: typography.fontWeightBold,
  },
});
