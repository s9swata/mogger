import { useCallback, useEffect, useRef, useState } from "react";
import {
  Text,
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Image,
  useWindowDimensions,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme/colors";
import { font, fonts, type } from "../theme/typography";
import { useFaceStore } from "../store/useFaceStore";
import { useUserStore } from "../store/useUserStore";
import { submitScore } from "../lib/api/leaderboard";
import { claimUsername } from "../lib/api/username";
import {
  toDisplayScores,
  type ScoreCard,
} from "../lib/geometry/displayScores";
import {
  FloatingTabBar,
  FLOATING_TAB_INSET,
} from "../components/FloatingTabBar";

const androidPad =
  Platform.OS === "android" ? ({ includeFontPadding: false } as const) : {};

function scoreColor(score: number): string {
  if (score >= 75) return colors.systemGreen;
  if (score >= 50) return colors.systemOrange;
  return colors.systemRed;
}

function ScoreMetricCard({
  card,
  width,
}: {
  card: ScoreCard;
  width: number;
}) {
  const hasScore = typeof card.score === "number";
  const score = card.score ?? 0;
  const accent = hasScore ? scoreColor(score) : colors.label;

  return (
    <View style={[styles.metricCard, { width }]}>
      <Text style={styles.metricLabel} numberOfLines={1}>
        {card.label}
      </Text>
      <Text style={styles.metricHint} numberOfLines={1}>
        {card.hint}
      </Text>
      {card.valueLabel ? (
        <Text style={styles.metricShape} numberOfLines={1}>
          {card.valueLabel}
        </Text>
      ) : null}
      {hasScore ? (
        <>
          <Text
            style={[styles.metricScore, { color: accent }]}
            numberOfLines={1}
          >
            {Math.round(score)}
          </Text>
          <View style={styles.metricTrack}>
            <View
              style={[
                styles.metricFill,
                {
                  width: `${Math.min(100, Math.max(0, score))}%`,
                  backgroundColor: accent,
                },
              ]}
            />
          </View>
        </>
      ) : null}
    </View>
  );
}

export default function ResultsScreen() {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const lastMetrics = useFaceStore((s) => s.lastMetrics);
  const lastImageUri = useFaceStore((s) => s.lastImageUri);
  const error = useFaceStore((s) => s.error);
  const clearSession = useFaceStore((s) => s.clearSession);
  const username = useUserStore((s) => s.username);
  const clientId = useUserStore((s) => s.clientId);
  const ensureClientId = useUserStore((s) => s.ensureClientId);

  const [scoreStatus, setScoreStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [startingScan, setStartingScan] = useState(false);

  const scoreSubmittedFor = useRef<string | null>(null);
  const navigating = useRef(false);

  const goCapture = useCallback(() => {
    if (navigating.current || startingScan) return;
    navigating.current = true;
    setStartingScan(true);
    clearSession();
    router.replace("/capture");
    setTimeout(() => {
      navigating.current = false;
      setStartingScan(false);
    }, 800);
  }, [clearSession, router, startingScan]);

  useEffect(() => {
    if (!lastMetrics || !username) return;

    const score = lastMetrics.scores?.overall ?? lastMetrics.symmetry.overall;
    const key = `${username}|${score}|${lastMetrics.faceShape.shape}`;
    if (scoreSubmittedFor.current === key) return;
    scoreSubmittedFor.current = key;

    setScoreStatus("saving");
    void (async () => {
      try {
        const id = clientId ?? (await ensureClientId());
        // Ensure this device owns the name (covers pre-unique installs)
        await claimUsername(username, id);
        await submitScore(username, score, id);
        setScoreStatus("saved");
      } catch {
        setScoreStatus("error");
      }
    })();
  }, [lastMetrics, username, clientId, ensureClientId]);

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorIcon}>!</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Pressable
          style={[styles.button, startingScan && styles.buttonDisabled]}
          onPress={goCapture}
          disabled={startingScan}
        >
          <Text style={styles.buttonText}>
            {startingScan ? "Opening camera…" : "Try Again"}
          </Text>
        </Pressable>
      </View>
    );
  }

  if (!lastMetrics) {
    return (
      <View style={styles.center}>
        <Text style={styles.placeholder}>No analysis data available</Text>
        <Pressable
          style={[styles.button, startingScan && styles.buttonDisabled]}
          onPress={goCapture}
          disabled={startingScan}
        >
          <Text style={styles.buttonText}>
            {startingScan ? "Opening camera…" : "New Scan"}
          </Text>
        </Pressable>
      </View>
    );
  }

  const { mogScore, cards } = toDisplayScores(lastMetrics);
  const pad = 16;
  const gap = 10;
  const cardWidth = (windowWidth - pad * 2 - gap) / 2;

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        {lastImageUri ? (
          <View style={styles.photoWrap}>
            <Image
              source={{ uri: lastImageUri }}
              style={styles.photo}
              resizeMode="cover"
            />
          </View>
        ) : null}

        <View style={styles.mogCard}>
          {username ? (
            <Text style={styles.playerName} numberOfLines={1}>
              {username}
            </Text>
          ) : null}
          <Text style={styles.mogLabel} numberOfLines={1}>
            Mog score
          </Text>
          <Text style={styles.mogScore} numberOfLines={1}>
            {mogScore}
          </Text>
          {scoreStatus === "saving" ? (
            <Text style={styles.scoreStatus} numberOfLines={1}>
              Saving to leaderboard…
            </Text>
          ) : scoreStatus === "saved" ? (
            <Text
              style={[styles.scoreStatus, styles.scoreOk]}
              numberOfLines={1}
            >
              Score posted
            </Text>
          ) : scoreStatus === "error" ? (
            <Text
              style={[styles.scoreStatus, styles.scoreErr]}
              numberOfLines={1}
            >
              Couldn&apos;t save score
            </Text>
          ) : (
            <Text style={styles.scoreStatus} numberOfLines={1}>
              Photo stays on your phone
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle} numberOfLines={1}>
          Breakdown
        </Text>
        <View style={styles.grid}>
          {cards.map((card) => (
            <ScoreMetricCard key={card.id} card={card} width={cardWidth} />
          ))}
        </View>

        <View style={styles.actions}>
          <Pressable
            style={styles.button}
            onPress={() => router.push("/tips")}
          >
            <Text style={styles.buttonText}>Looksmax tips</Text>
          </Pressable>
          <Pressable
            style={[
              styles.secondaryButton,
              startingScan && styles.buttonDisabled,
            ]}
            onPress={goCapture}
            disabled={startingScan}
          >
            <Text style={styles.secondaryButtonText}>
              {startingScan ? "Opening camera…" : "New Scan"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
      <FloatingTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.systemBackground,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.systemBackground,
    padding: 24,
    gap: 16,
  },
  content: {
    padding: 16,
    paddingTop: 52,
    paddingBottom: FLOATING_TAB_INSET + 24,
    gap: 12,
    alignItems: "center",
  },
  photoWrap: {
    width: "72%",
    maxWidth: 280,
    aspectRatio: 3 / 4,
    alignSelf: "center",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.secondarySystemBackground,
    borderCurve: "continuous",
  },
  photo: {
    width: "100%",
    height: "100%",
  },
  mogCard: {
    width: "100%",
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingTop: 16,
    paddingBottom: 18,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 6,
    borderCurve: "continuous",
  },
  playerName: {
    ...font,
    fontSize: type.sm,
    color: colors.secondaryLabel,
    ...androidPad,
  },
  mogLabel: {
    ...font,
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    ...androidPad,
  },
  mogScore: {
    fontFamily: fonts.body,
    fontSize: 40,
    lineHeight: 48,
    color: colors.label,
    textAlign: "center",
    width: "100%",
    // slight top pad so empty font descent doesn’t make the number look clipped
    paddingTop: 4,
    marginBottom: 2,
    ...androidPad,
  },
  scoreStatus: {
    ...font,
    textAlign: "center",
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    ...androidPad,
  },
  scoreOk: {
    color: colors.systemGreen,
  },
  scoreErr: {
    color: colors.systemOrange,
  },
  sectionTitle: {
    ...font,
    alignSelf: "flex-start",
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 4,
    ...androidPad,
  },
  grid: {
    width: "100%",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metricCard: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 4,
    borderCurve: "continuous",
  },
  metricLabel: {
    ...font,
    fontSize: type.sm,
    color: colors.label,
    ...androidPad,
  },
  metricHint: {
    ...font,
    fontSize: type.xs,
    color: colors.tertiaryLabel,
    ...androidPad,
  },
  metricShape: {
    ...font,
    fontSize: type.md,
    color: colors.secondaryLabel,
    textTransform: "capitalize",
    ...androidPad,
  },
  metricScore: {
    fontFamily: fonts.body,
    fontSize: 22,
    lineHeight: 28,
    marginTop: 4,
    ...androidPad,
  },
  metricTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.tertiarySystemBackground,
    overflow: "hidden",
    marginTop: 6,
  },
  metricFill: {
    height: "100%",
    borderRadius: 2,
  },
  errorIcon: {
    ...font,
    fontSize: 32,
    color: colors.systemRed,
  },
  errorText: {
    ...font,
    fontSize: type.md,
    color: colors.secondaryLabel,
    textAlign: "center",
  },
  placeholder: {
    ...font,
    fontSize: type.md,
    color: colors.secondaryLabel,
  },
  actions: {
    width: "100%",
    marginTop: 8,
    gap: 10,
  },
  button: {
    paddingVertical: 14,
    backgroundColor: colors.label,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    ...font,
    fontSize: type.md,
    color: colors.systemBackground,
    ...androidPad,
  },
  secondaryButton: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.secondarySystemBackground,
  },
  secondaryButtonText: {
    ...font,
    fontSize: type.md,
    color: colors.label,
    ...androidPad,
  },
});
