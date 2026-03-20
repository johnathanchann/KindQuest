import { View, Text, StyleSheet, Platform } from 'react-native';
import Slider from '@react-native-community/slider';
import { Colors } from '@/constants/colors';

// UX FIX: No "lonely" label. Uses friendly anchors.
// From UX persona simulation: "Lonely" label causes users to lie.

type Props = {
  questionNumber: number;
  totalQuestions: number;
  value: number;
  onChange: (value: number) => void;
};

export function LonelinessSlider({
  questionNumber,
  totalQuestions,
  value,
  onChange,
}: Props) {
  return (
    <View style={styles.container}>
      {/* Progress dots */}
      <View style={styles.progressRow}>
        {Array.from({ length: totalQuestions }, (_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i < questionNumber ? styles.dotCompleted : null,
              i === questionNumber ? styles.dotCurrent : null,
            ]}
          />
        ))}
      </View>

      <Text style={styles.questionNumber}>
        {questionNumber + 1} of {totalQuestions}
      </Text>

      <Text style={styles.prompt}>How's your social battery right now?</Text>
      <Text style={styles.hint}>No wrong answers. This is just for you.</Text>

      <View style={styles.sliderContainer}>
        <View style={styles.labelRow}>
          <Text style={styles.anchorLabel}>Could use{'\n'}company</Text>
          <Text style={styles.anchorLabel}>Feeling{'\n'}good</Text>
        </View>

        <Slider
          style={styles.slider}
          minimumValue={0}
          maximumValue={1}
          step={0.1}
          value={value}
          onValueChange={onChange}
          minimumTrackTintColor={Colors.sage}
          maximumTrackTintColor={Colors.earthLight}
          thumbTintColor={Colors.sage}
        />

        {/* Emoji indicator */}
        <Text style={styles.emoji}>
          {value <= 0.2 ? '🫂' : value <= 0.4 ? '🌧️' : value <= 0.6 ? '☁️' : value <= 0.8 ? '🌤️' : '☀️'}
        </Text>
      </View>

      <Text style={styles.reassurance}>
        This stays completely private — it just helps us{'\n'}find the right match for you.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    alignItems: 'center',
  },
  progressRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.earthLight,
  },
  dotCompleted: {
    backgroundColor: Colors.sage,
  },
  dotCurrent: {
    backgroundColor: Colors.sage,
    width: 24,
    borderRadius: 5,
  },
  questionNumber: {
    fontSize: 12,
    color: Colors.darkLight,
    marginBottom: 16,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  prompt: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.dark,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 8,
  },
  hint: {
    fontSize: 14,
    color: Colors.darkLight,
    textAlign: 'center',
    marginBottom: 48,
  },
  sliderContainer: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 12,
  },
  anchorLabel: {
    fontSize: 14,
    color: Colors.slate,
    fontWeight: '500',
    textAlign: 'center',
  },
  slider: {
    width: '100%',
    height: 44,
  },
  emoji: {
    fontSize: 40,
    marginTop: 24,
  },
  reassurance: {
    marginTop: 40,
    fontSize: 12,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
  },
});
