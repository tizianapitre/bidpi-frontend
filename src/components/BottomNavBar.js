import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { colors, typography } from '../theme';
import { getPendingEmail, getRegistrationStep } from '../utils/storage';

const ITEMS = [
  { key: 'subastas', label: 'Subastas', iconActive: 'gavel',        iconInactive: 'gavel',          screen: 'MyAuctions' },
  { key: 'home',     label: 'Home',     iconActive: 'home',         iconInactive: 'home',           screen: 'Home' },
  { key: 'perfil',   label: 'Perfil',   iconActive: 'person',       iconInactive: 'person-outline', screen: 'Profile' },
];

export default function BottomNavBar({ navigation, activeTab = 'home' }) {
  const { isAuthenticated } = useAuth();

  const handlePress = async (item) => {
    if (!navigation) return;
    if ((item.key === 'subastas' || item.screen === 'Profile') && !isAuthenticated) {
      const step = await getRegistrationStep();
      if (step === 'pending_validation') {
        const email = await getPendingEmail();
        navigation.getParent()?.navigate('Login', {
          screen: 'RegisterStep1Success',
          params: { email },
        });
        return;
      }
      navigation.getParent()?.navigate('Login');
      return;
    }
    navigation.navigate(item.screen);
  };

  return (
    <View style={styles.nav}>
      {ITEMS.map((item) => {
        const active = activeTab === item.key;
        return (
          <TouchableOpacity
            key={item.key}
            style={[styles.item, active && styles.itemActive]}
            onPress={() => handlePress(item)}
            activeOpacity={0.75}
          >
            <MaterialIcons
              name={active ? item.iconActive : item.iconInactive}
              size={24}
              color={active ? colors.primaryContainer : colors.textMuted}
            />
            <Text style={[styles.label, active && styles.labelActive]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}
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
    paddingVertical: 10,
    paddingHorizontal: 8,
    shadowColor: '#191C1D',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 16,
    gap: 3,
  },
  itemActive: {
    backgroundColor: 'rgba(15,163,177,0.1)',
  },
  label: {
    fontSize: 10,
    fontWeight: typography.fontWeightBold,
    color: colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  labelActive: {
    color: colors.primaryContainer,
  },
});
