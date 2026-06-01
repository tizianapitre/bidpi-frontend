import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, typography } from '../theme';

export default function BottomNavBar({ navigation }) {
  const goHome = () => {
    if (navigation) {
      navigation.getParent()
        ? navigation.getParent().navigate('Main')
        : navigation.navigate('Home');
    }
  };

  return (
    <View style={styles.nav}>
      <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
        <MaterialIcons name="gavel" size={24} color={colors.textMuted} />
        <Text style={styles.navLabel}>Subastas</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItemHome} onPress={goHome} activeOpacity={0.8}>
        <MaterialIcons name="home" size={26} color={colors.primaryContainer} />
        <Text style={styles.navLabelHome}>Home</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
        <MaterialIcons name="person-outline" size={24} color={colors.textMuted} />
        <Text style={styles.navLabel}>Perfil</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 8,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  navLabel: {
    fontSize: 10,
    fontWeight: typography.fontWeightSemiBold,
    color: colors.textMuted,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  navItemHome: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    backgroundColor: 'rgba(15,163,177,0.08)',
    borderRadius: 16,
    paddingVertical: 8,
    marginHorizontal: 8,
  },
  navLabelHome: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.primaryContainer,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
