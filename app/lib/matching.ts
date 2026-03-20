// Neuro-Context Matching Algorithm
// Encodes Vibe Check answers into a 7-dimensional vector
// Uses cosine similarity with 70% mirror / 30% complement weighting

export type VibeCheckAnswers = {
  q1Recharge: string;
  q2Empathy: string;
  q3TwoAM: string;
  q4Weekend: string;
  q5Vibe: string;
  q6Loneliness: number; // 0.0 (lonely) to 1.0 (content)
  q7Need: string;
};

// Encode categorical answers to numeric values
const ENCODINGS: Record<string, Record<string, number>> = {
  q1Recharge: { solitude: 0, deep_convo: 0.5, group: 1 },
  q2Empathy: { listen: 0, advice: 0.5, humor: 1 },
  q3TwoAM: { worry: 0, existential: 0.33, creative: 0.67, sleep: 1 },
  q4Weekend: { cozy: 0, depends: 0.5, explore: 1 },
  q5Vibe: { rain: 0, campfire: 0.33, sunrise: 0.67, nightmarket: 1 },
  // q6 is already numeric
  q7Need: { deep_convo: 0, study: 0.33, get_out: 0.67, laugh: 1 },
};

export function encodeVibeCheck(answers: VibeCheckAnswers): number[] {
  return [
    ENCODINGS.q1Recharge[answers.q1Recharge] ?? 0.5,
    ENCODINGS.q2Empathy[answers.q2Empathy] ?? 0.5,
    ENCODINGS.q3TwoAM[answers.q3TwoAM] ?? 0.5,
    ENCODINGS.q4Weekend[answers.q4Weekend] ?? 0.5,
    ENCODINGS.q5Vibe[answers.q5Vibe] ?? 0.5,
    answers.q6Loneliness,
    ENCODINGS.q7Need[answers.q7Need] ?? 0.5,
  ];
}

// Cosine similarity between two vectors
export function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
}

// Complement score: how different are they on the energy/social axis?
// Higher complement = more different on Q1 (recharge) and Q4 (weekend)
export function complementScore(a: number[], b: number[]): number {
  const energyDiff = Math.abs(a[0] - b[0]); // Q1: recharge style
  const weekendDiff = Math.abs(a[3] - b[3]); // Q4: weekend style
  return (energyDiff + weekendDiff) / 2;
}

// Combined matching score: 70% mirror (similarity) + 30% complement (balance)
export function matchScore(vectorA: number[], vectorB: number[]): number {
  const mirror = cosineSimilarity(vectorA, vectorB);
  const complement = complementScore(vectorA, vectorB);
  return 0.7 * mirror + 0.3 * complement;
}

// Loneliness-aware safety gating
// Users with higher loneliness scores get priority matching
// Never expose loneliness score to users
export function lonelinessBoost(q6: number): number {
  // q6: 0 = lonely, 1 = content
  // Boost lonely users so they get matched faster
  return 1 + (1 - q6) * 0.3; // up to 30% boost
}

// Resonance label based on match score
export function getResonanceLabel(score: number): string {
  if (score >= 0.85) return 'Kindred Spirit';
  if (score >= 0.70) return 'Warm Connection';
  if (score >= 0.55) return 'Curious Match';
  if (score >= 0.40) return 'Interesting Contrast';
  return 'New Perspective';
}
