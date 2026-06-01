import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import AuctionDetailScreen from '../screens/AuctionDetailScreen';
import AuctionItemDetailScreen from '../screens/AuctionItemDetailScreen';
import CurrentItemScreen from '../screens/CurrentItemScreen';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator();

export default function MainNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.white },
        headerTintColor: colors.primary,
        headerTitleStyle: { fontWeight: '600', color: colors.textPrimary },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="Home"             component={HomeScreen}             options={{ headerShown: false }} />
      <Stack.Screen name="AuctionDetail"    component={AuctionDetailScreen}    options={{ headerShown: false }} />
      <Stack.Screen name="AuctionItemDetail" component={AuctionItemDetailScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CurrentItem"      component={CurrentItemScreen}      options={{ title: 'Sala de pujas' }} />
      <Stack.Screen name="Profile"          component={ProfileScreen}          options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}
