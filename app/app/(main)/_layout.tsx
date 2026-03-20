import { Tabs } from 'expo-router';
import { Text, Platform } from 'react-native';
import { Colors } from '@/constants/colors';

export default function MainLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.white,
          borderTopColor: Colors.earthLight,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 85 : 65,
          paddingBottom: Platform.OS === 'ios' ? 25 : 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: Colors.sage,
        tabBarInactiveTintColor: Colors.darkLight,
        tabBarLabelStyle: {
          fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
          fontSize: 10,
          fontWeight: '700',
          letterSpacing: 1,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Match',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 22 }}>🤝</Text>,
        }}
      />
      <Tabs.Screen
        name="chat/[matchId]"
        options={{
          title: 'Chat',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 22 }}>💬</Text>,
          href: null, // Hidden from tab bar — navigated to from match
        }}
      />
      <Tabs.Screen
        name="quest/[questId]"
        options={{
          title: 'Quest',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 22 }}>⚔️</Text>,
          href: null, // Hidden — navigated to from chat
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Me',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 22 }}>👤</Text>,
        }}
      />
    </Tabs>
  );
}
