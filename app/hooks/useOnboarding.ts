import { useState, useCallback, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Persists onboarding progress to AsyncStorage
// Survives app crashes, signal drops (Jin's train scenario)
// Each answer saved immediately — never lose progress

const STORAGE_KEY = 'kindquest_onboarding';

export type OnboardingAnswers = {
  q1Recharge?: string;
  q2Empathy?: string;
  q3TwoAM?: string;
  q4Weekend?: string;
  q5Vibe?: string;
  q6Loneliness?: number;
  q7Need?: string;
  genderPreference?: string;
  avoidBars?: boolean;
  avoidOutdoor?: boolean;
};

export function useOnboarding() {
  const [answers, setAnswers] = useState<OnboardingAnswers>({});
  const [loaded, setLoaded] = useState(false);

  // Load saved progress on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored) {
        try {
          setAnswers(JSON.parse(stored));
        } catch {
          // Corrupted data — start fresh
        }
      }
      setLoaded(true);
    });
  }, []);

  // Save a single answer immediately
  const saveAnswer = useCallback(
    async (key: keyof OnboardingAnswers, value: string | number | boolean) => {
      const updated = { ...answers, [key]: value };
      setAnswers(updated);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    },
    [answers]
  );

  // Clear all progress (after successful submission)
  const clearProgress = useCallback(async () => {
    setAnswers({});
    await AsyncStorage.removeItem(STORAGE_KEY);
  }, []);

  // How many questions answered (out of 7 + comfort prefs)
  const progress = Object.keys(answers).filter(
    (k) => answers[k as keyof OnboardingAnswers] !== undefined
  ).length;

  const isComplete = answers.q1Recharge !== undefined &&
    answers.q2Empathy !== undefined &&
    answers.q3TwoAM !== undefined &&
    answers.q4Weekend !== undefined &&
    answers.q5Vibe !== undefined &&
    answers.q6Loneliness !== undefined &&
    answers.q7Need !== undefined;

  return { answers, saveAnswer, clearProgress, progress, isComplete, loaded };
}
