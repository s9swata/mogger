import { useEffect, useState } from "react";
import {

  Text,
  View,
  TextInput,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,

} from "react-native";
import { Redirect, useRouter } from "expo-router";
import { colors } from "../theme/colors";
import { font, fonts, type } from "../theme/typography";
import { useUserStore } from "../store/useUserStore";
import {
  claimUsername,
  UsernameTakenError,
} from "../lib/api/username";

export default function WelcomeScreen() {
  const router = useRouter();
  const username = useUserStore((s) => s.username);
  const loaded = useUserStore((s) => s.loaded);
  const loadUsername = useUserStore((s) => s.loadUsername);
  const setUsername = useUserStore((s) => s.setUsername);
  const ensureClientId = useUserStore((s) => s.ensureClientId);

  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadUsername();
  }, [loadUsername]);

  // Still hydrating AsyncStorage — dark shell, not a blank window
  if (!loaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.label} />
      </View>
    );
  }

  // Returning user: declarative redirect (safer than replace() in useEffect
  // on cold start, which can drop and leave a blank/white screen)
  if (username) {
    return <Redirect href="/capture" />;
  }

  const onContinue = async () => {
    const name = draft.trim();
    if (!name || saving) return;
    setSaving(true);
    setError(null);
    try {
      const clientId = await ensureClientId();
      const claimed = await claimUsername(name, clientId);
      await setUsername(claimed.username);
      router.replace("/capture");
    } catch (e) {
      if (e instanceof UsernameTakenError) {
        setError("That username is taken. Try another.");
      } else {
        setError("Could not save username. Check your connection.");
      }
    } finally {
      setSaving(false);
    }
  };

  const canContinue = draft.trim().length > 0 && !saving;

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.hero}>
        <Text style={styles.kicker} numberOfLines={1}>
          WELCOME TO
        </Text>
        <Text style={styles.title} numberOfLines={1}>
          MOGGER
        </Text>
        <Text style={styles.tagline} numberOfLines={1}>
          Time to find out who really mogs.
        </Text>
        <Text style={styles.body}>
          Scan your face, get a symmetry score, and climb the leaderboard. No
          filters. No mercy. Just numbers.
        </Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label} numberOfLines={1}>
          Choose your username
        </Text>
        <TextInput
          style={[styles.input, error ? styles.inputError : null]}
          value={draft}
          onChangeText={(t) => {
            setDraft(t);
            if (error) setError(null);
          }}
          placeholder="e.g. jawline_king"
          placeholderTextColor={colors.tertiaryLabel}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={32}
          returnKeyType="done"
          onSubmitEditing={() => {
            void onContinue();
          }}
        />
        {error ? (
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
        ) : null}

        <Pressable
          style={[styles.button, !canContinue && styles.buttonDisabled]}
          onPress={() => {
            void onContinue();
          }}
          disabled={!canContinue}
        >
          <Text style={styles.buttonText} numberOfLines={1}>
            {saving ? "Saving…" : "Enter the arena"}
          </Text>
        </Pressable>

        <Pressable
          style={styles.linkButton}
          onPress={() => router.push("/leaderboard")}
        >
          <Text style={styles.linkText} numberOfLines={1}>
            View leaderboard
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.systemBackground,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    flex: 1,
    backgroundColor: colors.systemBackground,
    paddingHorizontal: 24,
    paddingTop: 88,
    paddingBottom: 40,
    justifyContent: "space-between",
  },
  hero: {
    gap: 8,
  },
  kicker: {
    ...font,
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    letterSpacing: 1.5,
  },
  title: {
    fontFamily: fonts.body,
    fontSize: type.hero,
    color: colors.label,
    letterSpacing: 0.5,
  },
  tagline: {
    ...font,
    fontSize: type.lg,
    color: colors.label,
    marginTop: 2,
  },
  body: {
    ...font,
    fontSize: type.md,
    lineHeight: 20,
    color: colors.secondaryLabel,
    marginTop: 2,
  },
  form: {
    gap: 10,
  },
  label: {
    ...font,
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  input: {
    ...font,
    backgroundColor: colors.secondarySystemBackground,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: type.md,
    color: colors.label,
    borderCurve: "continuous",
  },
  inputError: {
    borderColor: colors.systemRed,
  },
  errorText: {
    ...font,
    fontSize: type.sm,
    color: colors.systemRed,
  },
  button: {
    paddingVertical: 14,
    backgroundColor: colors.label,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    ...font,
    fontSize: type.md,
    color: colors.systemBackground,
  },
  linkButton: {
    paddingVertical: 12,
    alignItems: "center",
  },
  linkText: {
    ...font,
    fontSize: type.sm,
    color: colors.secondaryLabel,
  },
});
