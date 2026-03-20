import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { getResonanceLabel } from '@/lib/matching';
import { Colors } from '@/constants/colors';

type MatchData = {
  id: string;
  partner_archetype: string;
  compatibility_score: number;
  resonance_label: string;
  status: string;
  chat_room_id: string;
};

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [match, setMatch] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [finding, setFinding] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadCurrentMatch();

    // Subscribe to match updates
    const channel = supabase
      .channel('match-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `user1_id=eq.${user.id}`,
        },
        () => loadCurrentMatch()
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
          filter: `user2_id=eq.${user.id}`,
        },
        () => loadCurrentMatch()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const loadCurrentMatch = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('matches')
      .select('*')
      .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
      .in('status', ['active', 'quest_ready'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    setMatch(data);
    setLoading(false);
  };

  const requestMatch = async () => {
    setFinding(true);
    // Call the matching Edge Function
    const { error } = await supabase.functions.invoke('match', {
      body: { user_id: user?.id },
    });

    if (error) {
      // No match available yet — show waiting state
      setFinding(false);
    }
    // Match will appear via realtime subscription
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={Colors.sage} />
      </View>
    );
  }

  // No current match — waiting state
  if (!match) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.waitingEmoji}>🌟</Text>
          <Text style={styles.title}>
            {finding ? 'Searching...' : 'Ready for a Quest?'}
          </Text>
          <Text style={styles.subtitle}>
            {finding
              ? 'Looking for someone whose vibes match yours...'
              : 'One match at a time. No swiping.\nJust someone who thinks like you.'}
          </Text>

          {!finding && (
            <Pressable style={styles.matchButton} onPress={requestMatch}>
              <Text style={styles.matchButtonText}>Find My Match</Text>
            </Pressable>
          )}

          {finding && (
            <View style={styles.findingContainer}>
              <ActivityIndicator size="small" color={Colors.sage} />
              <Text style={styles.findingText}>
                This usually takes a moment...
              </Text>
            </View>
          )}
        </View>
      </View>
    );
  }

  // Active match — show partner info
  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>Your match</Text>

        {/* Partner avatar placeholder */}
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarEmoji}>🎭</Text>
        </View>

        <Text style={styles.archetypeLabel}>
          {match.partner_archetype?.replace('_', ' ')}
        </Text>

        <View style={styles.resonanceBadge}>
          <Text style={styles.resonanceText}>
            {match.resonance_label} — {Math.round(match.compatibility_score * 100)}%
          </Text>
        </View>

        <Pressable
          style={styles.chatButton}
          onPress={() => router.push(`/(main)/chat/${match.chat_room_id}`)}
        >
          <Text style={styles.chatButtonText}>Start Chatting</Text>
        </Pressable>

        {match.status === 'quest_ready' && (
          <Pressable
            style={styles.questButton}
            onPress={() => router.push(`/(main)/quest/${match.id}`)}
          >
            <Text style={styles.questButtonText}>Begin Sidequest</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  waitingEmoji: {
    fontSize: 64,
    marginBottom: 24,
  },
  title: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 24,
    fontWeight: '800',
    color: Colors.dark,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  matchButton: {
    backgroundColor: Colors.sage,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
  },
  matchButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  findingContainer: {
    alignItems: 'center',
    gap: 12,
  },
  findingText: {
    fontSize: 13,
    color: Colors.darkLight,
  },
  eyebrow: {
    fontSize: 12,
    color: Colors.darkLight,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 120,
    height: 120,
    borderRadius: 20,
    backgroundColor: Colors.sageLight + '40',
    borderWidth: 3,
    borderColor: Colors.sage,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatarEmoji: {
    fontSize: 48,
  },
  archetypeLabel: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 20,
    fontWeight: '700',
    color: Colors.sage,
    textTransform: 'capitalize',
    marginBottom: 12,
  },
  resonanceBadge: {
    backgroundColor: Colors.goldLight + '30',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 32,
  },
  resonanceText: {
    fontSize: 14,
    color: Colors.dark,
    fontWeight: '600',
  },
  chatButton: {
    backgroundColor: Colors.sage,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  chatButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  questButton: {
    backgroundColor: Colors.gold,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  questButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
