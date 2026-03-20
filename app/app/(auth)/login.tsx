import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { Colors } from '@/constants/colors';
import { supabase } from '@/lib/supabase/client';

const ALLOWED_DOMAINS = ['monash.edu'];

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const isValidEdu = (email: string) => {
    const domain = email.split('@')[1]?.toLowerCase();
    return ALLOWED_DOMAINS.some((d) => domain?.endsWith(d));
  };

  const handleLogin = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    if (!isValidEdu(trimmed)) {
      Alert.alert(
        'University Email Required',
        'KindQuest is currently available for Monash University students. Please use your @monash.edu email.'
      );
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        shouldCreateUser: true,
      },
    });

    if (error) {
      Alert.alert('Something went wrong', error.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  };

  if (sent) {
    return (
      <View style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.pixelTitle}>Check Your Email</Text>
          <Text style={styles.subtitle}>
            We sent a magic link to{'\n'}
            <Text style={styles.emailHighlight}>{email}</Text>
          </Text>
          <Text style={styles.hint}>
            Tap the link in the email to continue your quest.
          </Text>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => setSent(false)}
          >
            <Text style={styles.secondaryButtonText}>Try a different email</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <Text style={styles.pixelTitle}>KindQuest</Text>
        <Text style={styles.subtitle}>
          Connect with real humans.{'\n'}No faces. No pressure. Just vibes.
        </Text>

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="your.name@monash.edu"
            placeholderTextColor={Colors.slateLight}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            editable={!loading}
          />
        </View>

        <Pressable
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading || !email.trim()}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Sending...' : 'Begin Your Quest'}
          </Text>
        </Pressable>

        <Text style={styles.privacy}>
          No passwords. No data selling.{'\n'}Just a magic link to your .edu email.
        </Text>
      </View>
    </KeyboardAvoidingView>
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
  pixelTitle: {
    fontFamily: Platform.select({ ios: 'Courier', android: 'monospace' }),
    fontSize: 32,
    fontWeight: '800',
    color: Colors.sage,
    marginBottom: 16,
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.dark,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  inputContainer: {
    width: '100%',
    marginBottom: 20,
  },
  input: {
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.earthLight,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    fontSize: 16,
    color: Colors.dark,
    width: '100%',
  },
  button: {
    backgroundColor: Colors.sage,
    paddingHorizontal: 40,
    paddingVertical: 16,
    borderRadius: 12,
    width: '100%',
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
  secondaryButton: {
    marginTop: 24,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: Colors.slate,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  privacy: {
    marginTop: 24,
    fontSize: 12,
    color: Colors.darkLight,
    textAlign: 'center',
    lineHeight: 18,
  },
  emailHighlight: {
    fontWeight: '700',
    color: Colors.sage,
  },
  hint: {
    fontSize: 14,
    color: Colors.darkLight,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
  },
});
