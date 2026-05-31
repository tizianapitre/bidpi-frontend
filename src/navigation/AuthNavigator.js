import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import LoginScreen from '../screens/LoginScreen';
import RegisterStep1Screen from '../screens/RegisterStep1Screen';
import RegisterStep1SuccessScreen from '../screens/RegisterStep1SuccessScreen';
import RegisterStep2Screen from '../screens/RegisterStep2Screen';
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
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
      <Stack.Screen name="RegisterStep1" component={RegisterStep1Screen} options={{ title: 'Registro' }} />
      <Stack.Screen name="RegisterStep1Success" component={RegisterStep1SuccessScreen} options={{ title: 'Solicitud enviada', headerBackVisible: false }} />
      <Stack.Screen name="RegisterStep2" component={RegisterStep2Screen} options={{ title: 'Registro — Paso 2' }} />
    </Stack.Navigator>
  );
}
