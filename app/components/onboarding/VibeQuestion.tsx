import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { Colors } from '@/constants/colors';

type Option = {
  value: string;
  label: string;
  emoji: string;
};

type Props = {
  questionNumber: number;
  totalQuestions: number;
  prompt: string;
  options: Option[];
  selectedValue?: string;
  onSelect: (value: string) => void;
};

export function VibeQuestion({
  questionNumber,
  totalQuestions,
  prompt,
  options,
  selectedValue,
  onSelect,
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

      <Text style={styles.prompt}>{prompt}</Text>

      <View style={styles.options}>
        {options.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.option,
              selectedValue === option.value && styles.optionSelected,
            ]}
            onPress={() => onSelect(option.value)}
          >
            <Text style={styles.optionEmoji}>{option.emoji}</Text>
            <Text
              style={[
                styles.optionLabel,
                selectedValue === option.value && styles.optionLabelSelected,
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>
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
    marginBottom: 40,
    paddingHorizontal: 8,
  },
  options: {
    width: '100%',
    gap: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.earthLight,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 20,
    gap: 14,
  },
  optionSelected: {
    borderColor: Colors.sage,
    backgroundColor: Colors.sageLight + '30', // 30 = ~19% opacity
  },
  optionEmoji: {
    fontSize: 24,
  },
  optionLabel: {
    fontSize: 16,
    color: Colors.dark,
    fontWeight: '500',
    flex: 1,
  },
  optionLabelSelected: {
    color: Colors.sageDark,
    fontWeight: '700',
  },
});
