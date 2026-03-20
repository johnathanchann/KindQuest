import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { QUEST_DEFINITIONS, type QuestType } from '@/constants/quests';
import { Colors } from '@/constants/colors';

type QuestData = {
  id: string;
  type: QuestType;
  status: string;
  location_name: string;
  location_lat: number;
  location_lng: number;
  scheduled_at: string | null;
  my_verified: boolean;
  partner_verified: boolean;
};

export default function QuestScreen() {
  const { questId } = useLocalSearchParams<{ questId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [quest, setQuest] = useState<QuestData | null>(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    if (!questId || !user) return;
    loadQuest();

    const channel = supabase
      .channel(`quest-${questId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'quest_participants',
          filter: `quest_id=eq.${questId}`,
        },
        () => loadQuest()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [questId, user]);

  const loadQuest = async () => {
    if (!questId || !user) return;

    const { data: questData } = await supabase
      .from('quests')
      .select(`
        *,
        quest_participants(user_id, verified)
      `)
      .eq('id', questId)
      .single();

    if (!questData) return;

    const myParticipant = questData.quest_participants?.find(
      (p: any) => p.user_id === user.id
    );
    const partnerParticipant = questData.quest_participants?.find(
      (p: any) => p.user_id !== user.id
    );

    setQuest({
      id: questData.id,
      type: questData.type,
      status: questData.status,
      location_name: questData.location_name,
      location_lat: questData.location_lat,
      location_lng: questData.location_lng,
      scheduled_at: questData.scheduled_at,
      my_verified: myParticipant?.verified ?? false,
      partner_verified: partnerParticipant?.verified ?? false,
    });
  };

  const handleVerify = async () => {
    // In production: open camera for QR scan
    // For now: call verify edge function directly
    const { error } = await supabase.functions.invoke('verify-qr', {
      body: { quest_id: questId, user_id: user?.id },
    });

    if (error) {
      Alert.alert('Verification failed', 'Make sure you\'re both at the location.');
    } else {
      loadQuest();
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel Quest',
      'No penalty — you can always try again later.',
      [
        { text: 'Keep Quest', style: 'cancel' },
        {
          text: 'Cancel',
          style: 'destructive',
          onPress: async () => {
            await supabase
              .from('quests')
              .update({ status: 'cancelled' })
              .eq('id', questId);
            router.back();
          },
        },
      ]
    );
  };

  if (!quest) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading quest...</Text>
      </View>
    );
  }

  const def = QUEST_DEFINITIONS[quest.type];
  const bothVerified = quest.my_verified && quest.partner_verified;

  if (bothVerified) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.celebrateEmoji}>🎉</Text>
          <Text style={styles.title}>Quest Complete!</Text>
          <Text style={styles.subtitle}>
            Real names revealed. A real connection made.
          </Text>

          <View style={styles.rewardCard}>
            <Text style={styles.rewardLabel}>Rewards</Text>
            <Text style={styles.rewardItem}>+{def.xpReward} XP</Text>
            <Text style={styles.rewardItem}>
              New item: {def.avatarItemReward.replace('_', ' ')}
            </Text>
          </View>

          <Pressable
            style={styles.primaryButton}
            onPress={() => router.replace('/(main)/home')}
          >
            <Text style={styles.primaryButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.questEmoji}>
          {quest.type === 'study' ? '📚' :
           quest.type === 'talk' ? '☕' :
           quest.type === 'explore' ? '🗺️' : '🎮'}
        </Text>

        <Text style={styles.title}>{def.label}</Text>
        <Text style={styles.description}>{def.description}</Text>

        <View style={styles.detailCard}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Where</Text>
            <Text style={styles.detailValue}>{quest.location_name}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Duration</Text>
            <Text style={styles.detailValue}>{def.duration}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Challenge</Text>
            <Text style={styles.detailValue}>{def.microChallenge}</Text>
          </View>
        </View>

        {/* Verification status */}
        <View style={styles.verifySection}>
          <Text style={styles.verifyTitle}>Meetup Verification</Text>
          <View style={styles.verifyRow}>
            <View style={[styles.verifyDot, quest.my_verified && styles.verifyDotDone]} />
            <Text style={styles.verifyText}>
              You: {quest.my_verified ? 'Verified' : 'Not yet'}
            </Text>
          </View>
          <View style={styles.verifyRow}>
            <View style={[styles.verifyDot, quest.partner_verified && styles.verifyDotDone]} />
            <Text style={styles.verifyText}>
              Partner: {quest.partner_verified ? 'Verified' : 'Not yet'}
            </Text>
          </View>
        </View>

        {!quest.my_verified && (
          <Pressable style={styles.primaryButton} onPress={handleVerify}>
            <Text style={styles.primaryButtonText}>Scan QR to Verify</Text>
          </Pressable>
        )}

        <Pressable style={styles.cancelButton} onPress={handleCancel}>
          <Text style={styles.cancelText}>Cancel Quest (no penalty)</Text>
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
    paddingTop: 60,
    alignItems: 'center',
  },
  loadingText: {
    paddingTop: 200,
    textAlign: 'center',
    color: Colors.darkLight,
    fontSize: 16,
  },
  questEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  celebrateEmoji: {
    fontSize: 72,
    marginBottom: 20,
  },
  title: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 24,
    fontWeight: '800',
    color: Colors.dark,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  detailCard: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    gap: 14,
    marginBottom: 24,
  },
  detailRow: {
    gap: 4,
  },
  detailLabel: {
    fontSize: 11,
    color: Colors.darkLight,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 15,
    color: Colors.dark,
    lineHeight: 21,
  },
  verifySection: {
    width: '100%',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    gap: 10,
  },
  verifyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.dark,
    marginBottom: 4,
  },
  verifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  verifyDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.earthLight,
  },
  verifyDotDone: {
    backgroundColor: Colors.success,
  },
  verifyText: {
    fontSize: 14,
    color: Colors.dark,
  },
  rewardCard: {
    backgroundColor: Colors.goldLight + '30',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    alignItems: 'center',
    gap: 8,
    marginBottom: 32,
  },
  rewardLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.dark,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  rewardItem: {
    fontSize: 16,
    color: Colors.dark,
    fontWeight: '600',
  },
  primaryButton: {
    backgroundColor: Colors.sage,
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelButton: {
    paddingVertical: 12,
  },
  cancelText: {
    color: Colors.slate,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
