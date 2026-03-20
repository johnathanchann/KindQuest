import { useState, useCallback } from 'react';
import { View, Pressable, Text, StyleSheet, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { VibeQuestion } from '@/components/onboarding/VibeQuestion';
import { LonelinessSlider } from '@/components/onboarding/LonelinessSlider';
import { useOnboarding } from '@/hooks/useOnboarding';
import { Colors } from '@/constants/colors';

const QUESTIONS = [
  {
    key: 'q1Recharge' as const,
    prompt: 'How do you recharge after a long day?',
    options: [
      { value: 'solitude', label: 'Alone time — just me and my thoughts', emoji: '🌙' },
      { value: 'deep_convo', label: 'A deep conversation with one person', emoji: '💬' },
      { value: 'group', label: 'Being around a group of people', emoji: '🎉' },
    ],
  },
  {
    key: 'q2Empathy' as const,
    prompt: 'A friend comes to you upset. Your instinct?',
    options: [
      { value: 'advice', label: 'Figure out the problem and fix it', emoji: '🔧' },
      { value: 'listen', label: 'Just listen and be there', emoji: '👂' },
      { value: 'humor', label: 'Make them laugh until they forget', emoji: '😄' },
    ],
  },
  {
    key: 'q3TwoAM' as const,
    prompt: 'It\'s 2am. Your brain is...',
    options: [
      { value: 'existential', label: 'Pondering the meaning of everything', emoji: '🌌' },
      { value: 'creative', label: 'Buzzing with ideas and plans', emoji: '💡' },
      { value: 'worry', label: 'Replaying that thing from 3 years ago', emoji: '😰' },
      { value: 'sleep', label: 'Sleeping, obviously', emoji: '😴' },
    ],
  },
  {
    key: 'q4Weekend' as const,
    prompt: 'Your perfect weekend?',
    options: [
      { value: 'explore', label: 'Explore somewhere I\'ve never been', emoji: '🗺️' },
      { value: 'cozy', label: 'Cozy at home with snacks and a show', emoji: '🛋️' },
      { value: 'depends', label: 'Depends on my mood honestly', emoji: '🎲' },
    ],
  },
  {
    key: 'q5Vibe' as const,
    prompt: 'Pick the vibe that speaks to you.',
    options: [
      { value: 'rain', label: 'Rain on a window', emoji: '🌧️' },
      { value: 'campfire', label: 'Campfire under stars', emoji: '🔥' },
      { value: 'sunrise', label: 'Sunrise hike', emoji: '🌅' },
      { value: 'nightmarket', label: 'Bustling night market', emoji: '🏮' },
    ],
  },
  // Q6 is the loneliness slider — handled separately
  {
    key: 'q7Need' as const,
    prompt: 'What do you need most right now?',
    options: [
      { value: 'study', label: 'A study buddy who actually shows up', emoji: '📚' },
      { value: 'deep_convo', label: 'Someone to have a real talk with', emoji: '🫂' },
      { value: 'get_out', label: 'A reason to get out and explore', emoji: '🚀' },
      { value: 'laugh', label: 'Someone to just laugh with', emoji: '😂' },
    ],
  },
];

const TOTAL_QUESTIONS = 7;

export default function VibeCheckScreen() {
  const router = useRouter();
  const { answers, saveAnswer, loaded } = useOnboarding();
  const [currentStep, setCurrentStep] = useState(0);
  const [sliderValue, setSliderValue] = useState(answers.q6Loneliness ?? 0.5);

  // Calculate which step to start from (resume from saved progress)
  const getInitialStep = useCallback(() => {
    const keys = ['q1Recharge', 'q2Empathy', 'q3TwoAM', 'q4Weekend', 'q5Vibe', 'q6Loneliness', 'q7Need'];
    for (let i = 0; i < keys.length; i++) {
      if (answers[keys[i] as keyof typeof answers] === undefined) return i;
    }
    return keys.length; // All complete
  }, [answers]);

  if (!loaded) return null;

  const handleSelect = async (value: string) => {
    const question = currentStep < 5 ? QUESTIONS[currentStep] : QUESTIONS[currentStep - 1];
    const key = currentStep === 5 ? 'q6Loneliness' : currentStep === 6 ? 'q7Need' : QUESTIONS[currentStep].key;

    await saveAnswer(key, value);

    // Auto-advance after selection with a brief delay for visual feedback
    setTimeout(() => {
      if (currentStep < TOTAL_QUESTIONS - 1) {
        setCurrentStep((s) => s + 1);
      } else {
        // All 7 questions done — go to comfort preferences
        router.push('/(onboarding)/comfort');
      }
    }, 300);
  };

  const handleSliderDone = async () => {
    await saveAnswer('q6Loneliness', sliderValue);
    setCurrentStep(6); // Move to Q7
  };

  // Q6 is the loneliness slider
  if (currentStep === 5) {
    return (
      <View style={styles.container}>
        <LonelinessSlider
          questionNumber={5}
          totalQuestions={TOTAL_QUESTIONS}
          value={sliderValue}
          onChange={setSliderValue}
        />
        <View style={styles.buttonContainer}>
          <Pressable style={styles.nextButton} onPress={handleSliderDone}>
            <Text style={styles.nextButtonText}>Continue</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Map step to question index (Q6 is slider, so Q7 is at index 5 in QUESTIONS array)
  const questionIndex = currentStep > 5 ? currentStep - 1 : currentStep;
  const question = QUESTIONS[questionIndex];

  return (
    <View style={styles.container}>
      <VibeQuestion
        questionNumber={currentStep}
        totalQuestions={TOTAL_QUESTIONS}
        prompt={question.prompt}
        options={question.options}
        selectedValue={answers[question.key] as string | undefined}
        onSelect={handleSelect}
      />
      {currentStep > 0 && (
        <Pressable
          style={styles.backButton}
          onPress={() => setCurrentStep((s) => s - 1)}
        >
          <Text style={styles.backButtonText}>Back</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.cream,
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  nextButton: {
    backgroundColor: Colors.sage,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  nextButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 56 : 40,
    left: 20,
    padding: 8,
  },
  backButtonText: {
    color: Colors.slate,
    fontSize: 14,
  },
});
