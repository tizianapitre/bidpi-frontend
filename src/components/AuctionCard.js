import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { API_BASE_URL } from '../config';

const STATUS_COLORS = {
  en_vivo: colors.statusAbierta,
  programada: colors.statusAbierta,
  cerrada: colors.statusCerrada,
};

const STATUS_LABELS = {
  en_vivo: 'En Vivo',
  programada: 'Programada',
  cerrada: 'Finalizada',
};

const CAT_COLORS = {
  comun: colors.catComun,
  especial: colors.catEspecial,
  plata: colors.catPlata,
  oro: colors.catOro,
  platino: colors.catPlatino,
};

const getStatusKey = (auction) => {
  const rawStatus = auction.estadoOnline || auction.estado || '';
  const status = rawStatus.toString().trim().toLowerCase();
  if (status === 'en_vivo') return 'en_vivo';
  if (status === 'programada') return 'programada';
  if (status === 'abierta') return 'en_vivo';
  return status;
};

export default function AuctionCard({ auction, onPress }) {
  const statusKey = getStatusKey(auction);
  const statusColor = STATUS_COLORS[statusKey] || colors.statusCerrada;
  const statusLabel = STATUS_LABELS[statusKey] || auction.estadoOnline || auction.estado;
  const catColor = CAT_COLORS[auction.categoria] || colors.catComun;
  const coverUri = auction.portadaUrl
    ? (auction.portadaUrl.startsWith('http') ? auction.portadaUrl : `${API_BASE_URL}${auction.portadaUrl}`)
    : null;
  const categoryLabel = auction.categoria
    ? auction.categoria.charAt(0).toUpperCase() + auction.categoria.slice(1)
    : 'Categoría';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      {coverUri && <Image source={{ uri: coverUri }} style={styles.cover} resizeMode="cover" />}
      <View style={[styles.cardHeader, { backgroundColor: statusColor + '18' }]}>
        <View style={[styles.badge, { backgroundColor: statusColor }]}>
          <Text style={styles.badgeText}>{statusLabel}</Text>
        </View>
        <View style={[styles.catBadge, { borderColor: catColor }]}>
          <Text style={[styles.catText, { color: catColor }]}>{categoryLabel}</Text>
        </View>
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={1}>
          Subasta #{auction.id}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {auction.ubicacion || 'Ubicación no especificada'}
        </Text>

        <View style={styles.row}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Fecha</Text>
            <Text style={styles.infoValue}>{auction.fecha}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Hora</Text>
            <Text style={styles.infoValue}>{auction.hora?.slice(0, 5)}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Moneda</Text>
            <Text style={[styles.infoValue, { color: colors.primary }]}>{auction.moneda}</Text>
          </View>
        </View>

        {auction.subastador && (
          <Text style={styles.auctioneer}>
            Subastador: {auction.subastador.nombre}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadows.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  cover: {
    width: '100%',
    height: 170,
    backgroundColor: colors.surfaceContainer,
  },
  badge: {
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  badgeText: {
    color: colors.white,
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightSemiBold,
  },
  catBadge: {
    borderRadius: radii.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
  },
  catText: {
    fontSize: typography.fontSizeXS,
    fontWeight: typography.fontWeightMedium,
  },
  body: { padding: spacing.lg },
  title: {
    fontSize: typography.fontSizeLG,
    fontWeight: typography.fontWeightBold,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: typography.fontSizeSM,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.lg,
    marginBottom: spacing.sm,
  },
  infoItem: { flex: 1 },
  infoLabel: {
    fontSize: typography.fontSizeXS,
    color: colors.textMuted,
    fontWeight: typography.fontWeightMedium,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: typography.fontSizeSM,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textPrimary,
  },
  auctioneer: {
    fontSize: typography.fontSizeXS,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
});
