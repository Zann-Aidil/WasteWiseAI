import React from 'react';
import { View, Text, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Colors, Typography, Radius } from '../theme/colors';
import { AuthProvider, useAuth } from '../context/AuthContext';

// ── Main Screens ──────────────────────────────────────────────────────────────
import HomeScreen     from '../screens/HomeScreen';
import ScanScreen     from '../screens/ScanScreen';
import MapScreen      from '../screens/MapScreen';
import CommunityScreen from '../screens/CommunityScreen';
import RewardScreen   from '../screens/RewardScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';

// ── Auth Screens ──────────────────────────────────────────────────────────────
import LoginScreen    from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';

const Tab   = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ─── Tab Config ───────────────────────────────────────────────────────────────
const TAB_CONFIG = [
  { name: 'Home',      label: 'Beranda',   icon: '🏠', screen: HomeScreen },
  { name: 'ScanAI',   label: 'Scan AI',   icon: '📸', screen: ScanScreen },
  { name: 'Map',      label: 'Peta',      icon: '🗺️',  screen: MapScreen },
  { name: 'Community',label: 'Komunitas', icon: '👥', screen: CommunityScreen },
  { name: 'Reward',   label: 'Reward',    icon: '🎁', screen: RewardScreen },
  { name: 'Analytics',label: 'Analitik',  icon: '📊', screen: AnalyticsScreen },
];

const TabIcon = ({ icon, label, focused }) => (
  <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
    <Text style={[tabStyles.icon, focused && tabStyles.iconActive]}>{icon}</Text>
    <Text style={[tabStyles.label, focused && tabStyles.labelActive]}>{label}</Text>
  </View>
);

const tabStyles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: 4, paddingHorizontal: 8,
    borderRadius: Radius.md, minWidth: 48,
  },
  iconWrapActive: { backgroundColor: Colors.primarySoft },
  icon: { fontSize: 20 },
  iconActive: { fontSize: 20 },
  label: { fontSize: 9, marginTop: 2, color: Colors.textMuted, fontWeight: Typography.weightMedium },
  labelActive: { color: Colors.primary, fontWeight: Typography.weightBold },
});

// ─── Main Tab Navigator ───────────────────────────────────────────────────────
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopWidth: 0.5,
          borderTopColor: Colors.border,
          height: Platform.OS === 'ios' ? 82 : 64,
          paddingBottom: Platform.OS === 'ios' ? 20 : 6,
          paddingTop: 6,
          paddingHorizontal: 4,
          elevation: 8,
          shadowColor: Colors.textPrimary,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 12,
        },
      }}
    >
      {TAB_CONFIG.map(cfg => (
        <Tab.Screen
          key={cfg.name}
          name={cfg.name}
          component={cfg.screen}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon icon={cfg.icon} label={cfg.label} focused={focused} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

// ─── Auth Stack Navigator ─────────────────────────────────────────────────────
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Stack.Screen name="Login"    component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
    </Stack.Navigator>
  );
}

// ─── Loading Screen ───────────────────────────────────────────────────────────
function LoadingScreen() {
  return (
    <View style={loadStyles.container}>
      <Text style={{ fontSize: 48, marginBottom: 16 }}>♻️</Text>
      <ActivityIndicator size="large" color={Colors.primary} />
      <Text style={loadStyles.text}>Memuat WasteWise AI...</Text>
    </View>
  );
}

const loadStyles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background },
  text: { marginTop: 12, fontSize: 14, color: Colors.textMuted, fontWeight: '500' },
});

// ─── Root Navigator (Auth-aware) ──────────────────────────────────────────────
function RootNavigator() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {user ? (
        <Stack.Screen name="Main" component={MainTabs} />
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}

// ─── App Navigator (root export) ─────────────────────────────────────────────
export default function AppNavigator() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}
