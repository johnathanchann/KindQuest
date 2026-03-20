import { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { ARCHETYPES } from '@/constants/archetypes';
import { Colors } from '@/constants/colors';

// Pixel art avatar placeholder — will be replaced with actual sprite rendering
function PixelAvatar({ archetype, size = 120 }: { archetype: string; size?: number }) {
  const colors: Record<string, string> = {
    deep_thinker: Colors.slate,
    social_explorer: Colors.sage,
    gentle_soul: Colors.earth,
    creative_spark: Colors.gold,
    steady_anchor: Colors.sageDark,
    quiet_adventurer: Colors.slateDark,
  };

  return (
    <View
      style={[
        styles.avatarPlaceholder,
        {
          width: size,
          height: size,
          backgroundColor: colors[archetype] ?? Colors.sage,
          borderRadius: size * 0.15,
        },
      ]}
    >
      <Text style={[styles.avatarEmoji, { fontSize: size * 0.4 }]}>
        {archetype === 'deep_thinker' ? '📖' :
         archetype === 'social_explorer' ? '🗺️' :
         archetype === 'gentle_soul' ? '🫂' :
         archetype === 'creative_spark' ? '💡' :
         archetype === 'steady_anchor' ? '🍵' : '📷'}
      </Text>
    </View>
  );
}

export default function AvatarScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [archetype, setArchetype] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('vibe_checks')
      .select('archetype_label')
      .eq('user_id', user.id)
      .single()
      .then(({ data }) => {
        setArchetype(data?.archetype_label ?? 'gentle_soul');
        setLoading(false);
      });
  }, [user]);

  if (loading || !archetype) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Crafting your avatar...</Text>
      </View>
    );
  }

  const info = ARCHETYPES[archetype];

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.eyebrow}>Your archetype</Text>
        <Text style={styles.title}>{info?.label ?? 'Adventurer'}</Text>
        <Text style={styles.description}>{info?.description}</Text>

        <View style={styles.avatarSection}>
          <PixelAvatar archetype={archetype} size={140} />
        </View>

        <Text style={styles.itemsLabel}>Starter items</Text>
        <View style={styles.itemsRow}>
          {info?.starterItems.map((item) => (
            <View key={item} style={styles.itemBadge}>
              <Text style={styles.itemName}>{item.replace('_', ' ')}</Text>
            </View>
          ))}
        </View>

        <Text style={styles.hint}>
          Earn more items by completing quests with real humans.{'\n'}
          No purchases. Ever.
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable
          style={styles.button}
          onPress={() => router.replace('/(main)/home')}
        >
          <Text style={styles.buttonText}>Find My Match</Text>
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
    flex: 1,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 16,
    color: Colors.darkLight,
    paddingTop: 200,
  },
  eyebrow: {
    fontSize: 12,
    color: Colors.darkLight,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 28,
    fontWeight: '800',
    color: Colors.sage,
    marginBottom: 8,
    letterSpacing: 1,
  },
  description: {
    fontSize: 15,
    color: Colors.dark,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  avatarSection: {
    marginBottom: 32,
    alignItems: 'center',
  },
  avatarPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: Colors.earthLight,
  },
  avatarEmoji: {
    textAlign: 'center',
  },
  itemsLabel: {
    fontSize: 12,
    color: Colors.darkLight,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  itemsRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  itemBadge: {
    backgroundColor: Colors.goldLight + '40',
    borderWidth: 1,
    borderColor: Colors.gold,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  itemName: {
    fontSize: 13,
    color: Colors.dark,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  hint: {
    marginTop: 24,
    fontSize: 12,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  button: {
    backgroundColor: Colors.sage,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
