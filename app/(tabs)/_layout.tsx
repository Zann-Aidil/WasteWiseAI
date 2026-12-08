import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppIcon } from '../../src/components/AppIcon';
import { Colors, FontFamily, Radius } from '../../src/theme/colors';

const TAB_CONFIG = [
  { name: 'index', label: 'Beranda', icon: 'home' },
  { name: 'scan', label: 'Scan', icon: 'scan' },
  { name: 'map', label: 'Peta', icon: 'map' },
  { name: 'community', label: 'Komunitas', icon: 'community' },
  { name: 'reward', label: 'Reward', icon: 'reward' },
  { name: 'analytics', label: 'Analitik', icon: 'analytics' },
];

const TabIcon = ({ icon, label, focused }: { icon: string; label: string; focused: boolean }) => (
  <View
    accessibilityLabel={label}
    style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}
  >
    <AppIcon name={icon} size={18} color={focused ? Colors.primary : Colors.textMuted} />
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      style={[tabStyles.label, focused && tabStyles.labelActive]}
    >
      {label}
    </Text>
  </View>
);

const tabStyles = StyleSheet.create({
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 44,
    paddingVertical: 4,
    paddingHorizontal: 3,
    borderRadius: Radius.md,
  },
  iconWrapActive: {
    backgroundColor: Colors.primarySoft,
  },
  label: {
    fontFamily: FontFamily.semiBold,
    fontSize: 10,
    marginTop: 3,
    color: Colors.textMuted,
    includeFontPadding: false,
  },
  labelActive: {
    fontFamily: FontFamily.bold,
    color: Colors.primary,
  },
});

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(8, insets.bottom);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        freezeOnBlur: true,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopWidth: 1,
          borderTopColor: Colors.border,
          height: 56 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          paddingHorizontal: 4,
        },
      }}
    >
      {TAB_CONFIG.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarAccessibilityLabel: tab.label,
            tabBarIcon: ({ focused }) => (
              <TabIcon icon={tab.icon} label={tab.label} focused={focused} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
