import { Tabs } from 'expo-router';
import { Platform, Text, View, StyleSheet } from 'react-native';
import { Colors, Typography, Radius } from '../../src/theme/colors';

const TAB_CONFIG = [
  { name: 'index',     label: 'Beranda',   icon: '🏠' },
  { name: 'scan',      label: 'Scan AI',   icon: '📸' },
  { name: 'map',       label: 'Peta',      icon: '🗺️' },
  { name: 'community', label: 'Komunitas', icon: '👥' },
  { name: 'reward',    label: 'Reward',    icon: '🎁' },
  { name: 'analytics', label: 'Analitik',  icon: '📊' },
];

const TabIcon = ({ icon, label, focused }: { icon: string; label: string; focused: boolean }) => (
  <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
    <Text style={tabStyles.icon}>{icon}</Text>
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
  label: { fontSize: 9, marginTop: 2, color: Colors.textMuted, fontWeight: '500' },
  labelActive: { color: Colors.primary, fontWeight: '700' },
});

export default function TabLayout() {
  return (
    <Tabs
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
      {TAB_CONFIG.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            tabBarIcon: ({ focused }) => (
              <TabIcon icon={tab.icon} label={tab.label} focused={focused} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
