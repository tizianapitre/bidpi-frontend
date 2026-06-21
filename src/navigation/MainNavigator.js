import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import AuctionDetailScreen from '../screens/AuctionDetailScreen';
import AuctionItemDetailScreen from '../screens/AuctionItemDetailScreen';
import CurrentItemScreen from '../screens/CurrentItemScreen';
import HomeScreen from '../screens/HomeScreen';
import MyAuctionsScreen from '../screens/MyAuctionsScreen';
import AddBankAccountScreen from '../screens/AddBankAccountScreen';
import AddCertifiedCheckScreen from '../screens/AddCertifiedCheckScreen';
import AddCreditCardScreen from '../screens/AddCreditCardScreen';
import NotificationDetailScreen from '../screens/NotificationDetailScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import PaymentMethodsScreen from '../screens/PaymentMethodsScreen';
import PenaltiesScreen from '../screens/PenaltiesScreen';
import PenaltyDetailScreen from '../screens/PenaltyDetailScreen';
import ProfileScreen from '../screens/ProfileScreen';
import PurchaseDetailScreen from '../screens/PurchaseDetailScreen';
import PurchasesScreen from '../screens/PurchasesScreen';
import SaleRequestCreateScreen from '../screens/SaleRequestCreateScreen';
import SaleRequestsScreen from '../screens/SaleRequestsScreen';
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
      <Stack.Screen name="Home"              component={HomeScreen}             options={{ headerShown: false }} />
      <Stack.Screen name="MyAuctions"        component={MyAuctionsScreen}       options={{ headerShown: false }} />
      <Stack.Screen name="Notifications"      component={NotificationsScreen}      options={{ headerShown: false }} />
      <Stack.Screen name="NotificationDetail" component={NotificationDetailScreen} options={{ headerShown: false }} />
      <Stack.Screen name="AuctionDetail"     component={AuctionDetailScreen}    options={{ headerShown: false }} />
      <Stack.Screen name="AuctionItemDetail" component={AuctionItemDetailScreen} options={{ headerShown: false }} />
      <Stack.Screen name="CurrentItem"       component={CurrentItemScreen}      options={{ headerShown: false }} />
      <Stack.Screen name="Profile"           component={ProfileScreen}          options={{ headerShown: false }} />
      <Stack.Screen name="Penalties"         component={PenaltiesScreen}        options={{ headerShown: false }} />
      <Stack.Screen name="PenaltyDetail"     component={PenaltyDetailScreen}    options={{ headerShown: false }} />
      <Stack.Screen name="Purchases"         component={PurchasesScreen}        options={{ headerShown: false }} />
      <Stack.Screen name="PurchaseDetail"    component={PurchaseDetailScreen}   options={{ headerShown: false }} />
      <Stack.Screen name="PaymentMethods"      component={PaymentMethodsScreen}      options={{ headerShown: false }} />
      <Stack.Screen name="AddCreditCard"      component={AddCreditCardScreen}       options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="AddBankAccount"     component={AddBankAccountScreen}      options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="AddCertifiedCheck"  component={AddCertifiedCheckScreen}   options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="SaleRequestCreate"  component={SaleRequestCreateScreen}   options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="SaleRequests"       component={SaleRequestsScreen}        options={{ headerShown: false, animation: 'fade' }} />
    </Stack.Navigator>
  );
}
