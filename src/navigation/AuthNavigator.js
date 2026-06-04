import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import AccountValidatedScreen from '../screens/AccountValidatedScreen';
import AddBankAccountScreen from '../screens/AddBankAccountScreen';
import AddCertifiedCheckScreen from '../screens/AddCertifiedCheckScreen';
import AddCreditCardScreen from '../screens/AddCreditCardScreen';
import LoginScreen from '../screens/LoginScreen';
import PasswordCreationScreen from '../screens/PasswordCreationScreen';
import RegisterStep1Screen from '../screens/RegisterStep1Screen';
import RegisterStep1SuccessScreen from '../screens/RegisterStep1SuccessScreen';
import RegistrationPaymentScreen from '../screens/RegistrationPaymentScreen';
import VerificationCodeScreen from '../screens/VerificationCodeScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '600', color: colors.textPrimary },
        headerShadowVisible: false,
      }}
    >
      {/* ── Autenticación ────────────────────────────────────────────────── */}
      <Stack.Screen name="Login"              component={LoginScreen}              options={{ headerShown: false }} />
      <Stack.Screen name="RegisterStep1"      component={RegisterStep1Screen}      options={{ headerShown: false }} />

      {/* ── Flujo de registro (post-envío) ───────────────────────────────── */}
      <Stack.Screen name="RegisterStep1Success" component={RegisterStep1SuccessScreen} options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="AccountValidated"     component={AccountValidatedScreen}     options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="VerificationCode"     component={VerificationCodeScreen}     options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="PasswordCreation"     component={PasswordCreationScreen}     options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }} />

      {/* ── Métodos de pago (flujo de registro) ──────────────────────────── */}
      <Stack.Screen name="RegistrationPayment" component={RegistrationPaymentScreen} options={{ headerShown: false, headerBackVisible: false, gestureEnabled: false }} />
      <Stack.Screen name="AddCreditCard"       component={AddCreditCardScreen}       options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="AddBankAccount"      component={AddBankAccountScreen}      options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="AddCertifiedCheck"   component={AddCertifiedCheckScreen}   options={{ headerShown: false, animation: 'fade' }} />
    </Stack.Navigator>
  );
}
