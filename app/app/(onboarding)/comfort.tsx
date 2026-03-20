import { useState } from 'react';
import { View, Text, Pressable, Switch, StyleSheet, Platform, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useOnboarding } from '@/hooks/useOnboarding';
import { useAuth } from '@/lib/supabase/auth-context';
import { supabase } from '@/lib/supabase/client';
import { encodeVibeCheck, type VibeCheckAnswers } from '@/lib/matching';
import { deriveArchetype } from '@/constants/archetypes';
import { Colors } from '@/constants/colors';

const GENDER_OPTIONS = [
  { value: 'any', label: 'Anyone is fine', emoji: '🌈' },
  { value: 'same', label: 'Same gender only', emoji: '👤' },
  { value: 'different', label: 'Different gender only', emoji: '👥' },
];

export default function ComfortScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { answers, saveAnswer, clearProgress } = useOnboarding();
  const [selectedGender, setSelectedGender] = useState(answers.genderPreference ?? 'any');
  const [avoidBars, setAvoidBars] = useState(answers.avoidBars ?? false);
  const [avoidOutdoor, setAvoidOutdoor] = useState(answers.avoidOutdoor ?? false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!user) return;
    setSubmitting(true);

    try {
      // Save comfort prefs locally
      await saveAnswer('genderPreference', selectedGender);
      await saveAnswer('avoidBars', avoidBars);
      await saveAnswer('avoidOutdoor', avoidOutdoor);

      // Build the full vibe check data
      const vibeAnswers: VibeCheckAnswers = {
        q1Recharge: answers.q1Recharge!,
        q2Empathy: answers.q2Empathy!,
        q3TwoAM: answers.q3TwoAM!,
        q4Weekend: answers.q4Weekend!,
        q5Vibe: answers.q5Vibe!,
        q6Loneliness: answers.q6Loneliness!,
        q7Need: answers.q7Need!,
      };

      // Compute matching vector and archetype
      const matchVector = encodeVibeCheck(vibeAnswers);
      const archetypeId = deriveArchetype({
        q1Recharge: vibeAnswers.q1Recharge,
        q3TwoAM: vibeAnswers.q3TwoAM,
        q7Need: vibeAnswers.q7Need,
      });

      // Save to Supabase: vibe_check
      const { error: vibeError } = await supabase.from('vibe_checks').upsert({
        user_id: user.id,
        q1_recharge: vibeAnswers.q1Recharge,
        q2_empathy: vibeAnswers.q2Empathy,
        q3_two_am: vibeAnswers.q3TwoAM,
        q4_weekend: vibeAnswers.q4Weekend,
        q5_vibe: vibeAnswers.q5Vibe,
        q6_loneliness: vibeAnswers.q6Loneliness,
        q7_need: vibeAnswers.q7Need,
        match_vector: matchVector,
        archetype_label: archetypeId,
      });

      if (vibeError) throw vibeError;

      // Save comfort preferences
      const { error: comfortError } = await supabase.from('comfort_preferences').upsert({
        user_id: user.id,
        gender_preference: selectedGender,
        avoid_bars: avoidBars,
        avoid_outdoor: avoidOutdoor,
      });

      if (comfortError) throw comfortError;

      // Save profile
      const { error: profileError } = await supabase.from('profiles').upsert({
        user_id: user.id,
        campus_id: 'monash_clayton',
        onboarding_complete: true,
      });

      if (profileError) throw profileError;

      // Clear local onboarding progress
      await clearProgress();

      // Navigate to avatar creation
      router.replace('/(onboarding)/avatar');
    } catch (error: any) {
      Alert.alert('Something went wrong', error?.message ?? 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Almost there!</Text>
        <Text style={styles.subtitle}>
          These help us find quest locations{'\n'}where you'll feel comfortable.
        </Text>

        {/* Gender preference */}
        <Text style={styles.sectionLabel}>Quest partner preference</Text>
        <View style={styles.options}>
          {GENDER_OPTIONS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[
                styles.option,
                selectedGender === opt.value && styles.optionSelected,
              ]}
              onPress={() => setSelectedGender(opt.value)}
            >
              <Text style={styles.optionEmoji}>{opt.emoji}</Text>
              <Text
                style={[
                  styles.optionLabel,
                  selectedGender === opt.value && styles.optionLabelSelected,
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Location comfort */}
        <Text style={[styles.sectionLabel, { marginTop: 32 }]}>Location comfort</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelGroup}>
            <Text style={styles.switchLabel}>Avoid bar/pub locations</Text>
            <Text style={styles.switchHint}>Quest locations will be cafes and campus spaces only</Text>
          </View>
          <Switch
            value={avoidBars}
            onValueChange={setAvoidBars}
            trackColor={{ true: Colors.sage, false: Colors.earthLight }}
            thumbColor={Colors.white}
          />
        </View>

        <View style={styles.switchRow}>
          <View style={styles.switchLabelGroup}>
            <Text style={styles.switchLabel}>Prefer indoor locations</Text>
            <Text style={styles.switchHint}>No parks or outdoor spaces for quests</Text>
          </View>
          <Switch
            value={avoidOutdoor}
            onValueChange={setAvoidOutdoor}
            trackColor={{ true: Colors.sage, false: Colors.earthLight }}
            thumbColor={Colors.white}
          />
        </View>

        <Text style={styles.reassurance}>
          You can change these anytime in settings.
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <Pressable
          style={[styles.button, submitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Setting up...' : 'Create My Avatar'}
          </Text>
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
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.dark,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 36,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.slate,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 12,
  },
  options: {
    gap: 10,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.earthLight,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  optionSelected: {
    borderColor: Colors.sage,
    backgroundColor: Colors.sageLight + '30',
  },
  optionEmoji: {
    fontSize: 20,
  },
  optionLabel: {
    fontSize: 15,
    color: Colors.dark,
    fontWeight: '500',
  },
  optionLabelSelected: {
    color: Colors.sageDark,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  switchLabelGroup: {
    flex: 1,
    marginRight: 12,
  },
  switchLabel: {
    fontSize: 15,
    color: Colors.dark,
    fontWeight: '500',
  },
  switchHint: {
    fontSize: 12,
    color: Colors.darkLight,
    marginTop: 2,
  },
  reassurance: {
    marginTop: 16,
    fontSize: 12,
    color: Colors.darkLight,
    textAlign: 'center',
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
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
