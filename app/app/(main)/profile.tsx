import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { getLevelFromXP, getXPProgress } from '@/constants/quests';
import { ARCHETYPES } from '@/constants/archetypes';
import { Colors } from '@/constants/colors';

type ProfileData = {
  xp: number;
  level: number;
  archetype: string;
  quests_completed: number;
  party_count: number;
};

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    if (!user) return;
    loadProfile();
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    const [userData, vibeData, questCount, partyCount] = await Promise.all([
      supabase.from('users').select('xp').eq('id', user.id).single(),
      supabase.from('vibe_checks').select('archetype_label').eq('user_id', user.id).single(),
      supabase
        .from('quest_participants')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id)
        .eq('verified', true),
      supabase
        .from('party_members')
        .select('id', { count: 'exact' })
        .eq('user_id', user.id),
    ]);

    const xp = userData.data?.xp ?? 0;
    setProfile({
      xp,
      level: getLevelFromXP(xp),
      archetype: vibeData.data?.archetype_label ?? 'gentle_soul',
      quests_completed: questCount.count ?? 0,
      party_count: partyCount.count ?? 0,
    });
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  if (!profile) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const { progress } = getXPProgress(profile.xp);
  const archInfo = ARCHETYPES[profile.archetype];

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Avatar */}
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarEmoji}>
            {profile.archetype === 'deep_thinker' ? '📖' :
             profile.archetype === 'social_explorer' ? '🗺️' :
             profile.archetype === 'gentle_soul' ? '🫂' :
             profile.archetype === 'creative_spark' ? '💡' :
             profile.archetype === 'steady_anchor' ? '🍵' : '📷'}
          </Text>
        </View>

        <Text style={styles.archetype}>{archInfo?.label ?? 'Adventurer'}</Text>

        {/* Level + XP */}
        <View style={styles.levelSection}>
          <Text style={styles.levelText}>Level {profile.level}</Text>
          <View style={styles.xpBarBg}>
            <View style={[styles.xpBarFill, { width: `${progress * 100}%` }]} />
          </View>
          <Text style={styles.xpText}>{profile.xp} XP</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{profile.quests_completed}</Text>
            <Text style={styles.statLabel}>Quests</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{profile.party_count}</Text>
            <Text style={styles.statLabel}>Party</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statNumber}>{profile.level}</Text>
            <Text style={styles.statLabel}>Level</Text>
          </View>
        </View>

        {/* Sign out */}
        <Pressable style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 80,
    alignItems: 'center',
  },
  loadingText: {
    paddingTop: 200,
    textAlign: 'center',
    fontSize: 16,
    color: Colors.darkLight,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 16,
    backgroundColor: Colors.sageLight + '40',
    borderWidth: 3,
    borderColor: Colors.sage,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarEmoji: {
    fontSize: 40,
  },
  archetype: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 22,
    fontWeight: '800',
    color: Colors.sage,
    marginBottom: 24,
  },
  levelSection: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 32,
  },
  levelText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.dark,
    marginBottom: 8,
  },
  xpBarBg: {
    width: '80%',
    height: 8,
    backgroundColor: Colors.earthLight,
    borderRadius: 4,
    overflow: 'hidden',
  },
  xpBarFill: {
    height: '100%',
    backgroundColor: Colors.gold,
    borderRadius: 4,
  },
  xpText: {
    fontSize: 12,
    color: Colors.darkLight,
    marginTop: 6,
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 32,
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.dark,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.darkLight,
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: Colors.earthLight,
  },
  signOutButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  signOutText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '500',
  },
});
