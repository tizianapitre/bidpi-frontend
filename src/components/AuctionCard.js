import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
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

const CAT_COLORS = {
  comun: colors.catComun,
  especial: colors.catEspecial,
  plata: colors.catPlata,
  oro: colors.catOro,
  platino: colors.catPlatino,
};

export default function AuctionCard({ auction, onPress }) {
  const statusColor = STATUS_COLORS[auction.estado] || colors.statusCerrada;
  const statusLabel = STATUS_LABELS[auction.estado] || auction.estado;
  const catColor = CAT_COLORS[auction.categoria] || colors.catComun;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.88}>
      {/* Header de color con estado */}
      <View style={[styles.cardHeader, { backgroundColor: statusColor + '18' }]}>
        <View style={[styles.badge, { backgroundColor: statusColor }]}>
          <Text style={styles.badgeText}>{statusLabel}</Text>
        </View>
        <View style={[styles.catBadge, { borderColor: catColor }]}>
          <Text style={[styles.catText, { color: catColor }]}>
            {auction.categoria?.charAt(0).toUpperCase() + auction.categoria?.slice(1)}
          </Text>
        </View>
      </View>

      {/* Cuerpo */}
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
