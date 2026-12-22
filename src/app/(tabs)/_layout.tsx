import { Tabs } from 'expo-router';
import React, { useEffect } from 'react';
import { ColorValue } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../components/ui';
import { useHaptics } from '../../hooks/useHaptics';
import { font, useTheme } from '../../theme';

function BouncyIcon({ name, focused, color }: { name: IconName; focused: boolean; color: string }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (focused && !reduce) s.set(withSequence(withTiming(0.8, { duration: 80 }), withSpring(1, { damping: 6, stiffness: 260 })));
  }, [focused, reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.get() }] }));
  return (
    <Animated.View style={style}>
      <Icon name={name} solid color={color} size={28} />
    </Animated.View>
  );
}

const tabIcon = (name: IconName) =>
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <BouncyIcon name={name} focused={focused} color={color as string} />;
  };

export default function TabLayout() {
  const { colors } = useTheme();
  const haptics = useHaptics();
  const insets = useSafeAreaInsets();
  // Each tab lights up in its own line color.
  const tab = (title: string, icon: IconName, line: number) => ({ title, tabBarIcon: tabIcon(icon), tabBarActiveTintColor: colors.topicsInk[line] });
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 2, height: 60 + insets.bottom, paddingTop: 5 },
        tabBarLabelStyle: { fontSize: 12, fontFamily: font.bold },
        tabBarAllowFontScaling: false,
      }}
      screenListeners={{ tabPress: () => haptics.play('light') }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home', 0)} />
      <Tabs.Screen name="practice" options={tab('Study', 'academic', 1)} />
      <Tabs.Screen name="lab" options={tab('Labs', 'terminal', 2)} />
      <Tabs.Screen name="cards" options={tab('Cards', 'cards', 3)} />
      <Tabs.Screen name="progress" options={tab('Progress', 'chart', 4)} />
    </Tabs>
  );
}
