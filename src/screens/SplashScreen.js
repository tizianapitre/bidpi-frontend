import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import {
  getPendingClienteId,
  getPendingEmail,
  getRegistrationStep,
} from '../utils/storage';

export default function SplashScreen({ navigation }) {
  const { loading, isAuthenticated } = useAuth();
  const spinValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  useEffect(() => {
    if (loading) return;

    let cancelled = false;

    const handleNav = async () => {
      await new Promise((r) => setTimeout(r, 1800));
      if (cancelled) return;

      const step = await getRegistrationStep();
      if (cancelled) return;

      // Flujo de registro en curso — redirigir a la pantalla correspondiente
      if (step === 'pending_validation') {
        const email = await getPendingEmail();
        navigation.replace('Login', {
          screen: 'RegisterStep1Success',
          params: { email },
        });
      } else if (step === 'account_validated') {
        navigation.replace('Login', { screen: 'AccountValidated' });
      } else if (step === 'verification_code') {
        navigation.replace('Login', { screen: 'VerificationCode' });
      } else if (step === 'create_password') {
        const clienteId = await getPendingClienteId();
        navigation.replace('Login', {
          screen: 'PasswordCreation',
          params: { clienteId },
        });
      } else if (step === 'payment_methods') {
        navigation.replace('Login', { screen: 'RegistrationPayment' });
      } else {
        // Sin registro en curso — flujo normal
        navigation.replace(isAuthenticated ? 'Main' : 'Login');
      }
    };

    handleNav();
    return () => { cancelled = true; };
  }, [loading, isAuthenticated]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <LinearGradient
      colors={['#0FA3B1', '#81DC5A']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <View style={styles.decorLeft} />
      <View style={styles.decorRight} />

      <View style={styles.content}>
        <Text style={styles.logo}>bidpi</Text>

        <View style={styles.loadingArea}>
          <Animated.View style={[styles.ring, { transform: [{ rotate: spin }] }]} />

          <View style={styles.metadata}>
            <Text style={styles.syncText}>Sincronizando Subastas</Text>
            <View style={styles.bar}>
              <View style={styles.barFill} />
            </View>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  decorLeft: {
    position: 'absolute',
    bottom: -96,
    left: -96,
    width: 384,
    height: 384,
    borderRadius: 192,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  decorRight: {
    position: 'absolute',
    top: -96,
    right: -96,
    width: 256,
    height: 256,
    borderRadius: 128,
    backgroundColor: 'rgba(129,220,90,0.20)',
  },
  content: {
    alignItems: 'center',
    gap: 48,
  },
  logo: {
    fontSize: 96,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -2,
  },
  loadingArea: {
    alignItems: 'center',
    gap: 24,
  },
  ring: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.20)',
    borderTopColor: '#ffffff',
  },
  metadata: {
    alignItems: 'center',
    gap: 4,
    opacity: 0.6,
  },
  syncText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#ffffff',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  bar: {
    width: 32,
    height: 2,
    borderRadius: 9999,
    backgroundColor: 'rgba(255,255,255,0.30)',
    overflow: 'hidden',
  },
  barFill: {
    width: '50%',
    height: '100%',
    backgroundColor: '#ffffff',
  },
});
