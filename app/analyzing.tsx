import { useEffect, useRef, useState } from "react";
import {

  Text,
  View,
  StyleSheet,
  Image,
  Animated,
  Easing,

} from "react-native";
import { useRouter } from "expo-router";
import { colors } from "../theme/colors";
import { font, fonts, type } from "../theme/typography";
import { useFaceStore } from "../store/useFaceStore";
import { analyzeFace } from "../lib/geometry/index";
import { buildDemoLandmarks } from "../lib/mediapipe/demoLandmarks";
import { useHistoryStore } from "../store/useHistoryStore";

const STEPS = [
  "Detecting facial landmarks",
  "Measuring symmetry",
  "Classifying face shape",
  "Computing proportions",
  "Finalizing scores",
] as const;

const STEP_MS = 700;
const MIN_TOTAL_MS = STEPS.length * STEP_MS;

export default function AnalyzingScreen() {
  const router = useRouter();
  const lastImageUri = useFaceStore((s) => s.lastImageUri);
  const setLastMetrics = useFaceStore((s) => s.setLastMetrics);
  const setError = useFaceStore((s) => s.setError);
  const setScanning = useFaceStore((s) => s.setScanning);
  const addToHistory = useFaceStore((s) => s.addToHistory);
  const addRecord = useHistoryStore((s) => s.addRecord);

  const [stepIndex, setStepIndex] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.4)).current;
  const started = useRef(false);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.4,
          duration: 800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [pulse]);

  useEffect(() => {
    if (!lastImageUri) {
      router.replace("/capture");
      return;
    }
    if (started.current) return;
    started.current = true;

    let cancelled = false;
    const start = Date.now();

    Animated.timing(progress, {
      toValue: 1,
      duration: MIN_TOTAL_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    const stepTimer = setInterval(() => {
      setStepIndex((i) => Math.min(i + 1, STEPS.length - 1));
    }, STEP_MS);

    (async () => {
      try {
        const landmarks = buildDemoLandmarks(lastImageUri);
        const metrics = analyzeFace(landmarks);

        const elapsed = Date.now() - start;
        const wait = Math.max(0, MIN_TOTAL_MS - elapsed);
        await new Promise((r) => setTimeout(r, wait));
        if (cancelled) return;

        setLastMetrics(metrics);
        setError(null);
        setScanning(false);

        const record = {
          id: `${Date.now()}`,
          timestamp: Date.now(),
          metrics,
          imageUri: lastImageUri,
        };
        addToHistory(record);
        void addRecord(record);

        router.replace("/results");
      } catch {
        if (cancelled) return;
        setScanning(false);
        setError("Could not analyze this photo. Try again with better lighting.");
        router.replace("/results");
      } finally {
        clearInterval(stepTimer);
      }
    })();

    return () => {
      cancelled = true;
      clearInterval(stepTimer);
    };
  }, [
    lastImageUri,
    progress,
    router,
    setLastMetrics,
    setError,
    setScanning,
    addToHistory,
    addRecord,
  ]);

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      {lastImageUri ? (
        <Image
          source={{ uri: lastImageUri }}
          style={StyleSheet.absoluteFill}
          blurRadius={24}
        />
      ) : null}
      <View style={styles.scrim} />

      <View style={styles.card}>
        {lastImageUri ? (
          <View style={styles.thumbWrap}>
            <Image source={{ uri: lastImageUri }} style={styles.thumb} />
            <Animated.View style={[styles.scanLine, { opacity: pulse }]} />
          </View>
        ) : null}

        <Text style={styles.title}>Analyzing your face</Text>
        <Text style={styles.subtitle}>{STEPS[stepIndex]}…</Text>

        <View style={styles.track}>
          <Animated.View style={[styles.fill, { width: barWidth }]} />
        </View>

        <View style={styles.steps}>
          {STEPS.map((label, i) => {
            const done = i < stepIndex;
            const active = i === stepIndex;
            return (
              <View key={label} style={styles.stepRow}>
                <View
                  style={[
                    styles.dot,
                    done && styles.dotDone,
                    active && styles.dotActive,
                  ]}
                />
                <Text
                  style={[
                    styles.stepLabel,
                    (done || active) && styles.stepLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.systemBackground,
    justifyContent: "center",
    padding: 24,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(9, 9, 11, 0.82)",
  },
  card: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 16,
    padding: 24,
    gap: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderCurve: "continuous",
  },
  thumbWrap: {
    alignSelf: "center",
    width: 112,
    height: 140,
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderCurve: "continuous",
  },
  thumb: {
    width: "100%",
    height: "100%",
  },
  scanLine: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "40%",
    height: 1,
    backgroundColor: colors.label,
  },
  title: {
    fontFamily: fonts.body,
    fontSize: type.xl,
    color: colors.label,
    textAlign: "center",
  },
  subtitle: {
    ...font,
    fontSize: type.sm,
    color: colors.secondaryLabel,
    textAlign: "center",
  },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.tertiarySystemBackground,
    overflow: "hidden",
    marginTop: 8,
  },
  fill: {
    height: "100%",
    borderRadius: 3,
    backgroundColor: colors.label,
  },
  steps: {
    marginTop: 8,
    gap: 10,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.muted,
  },
  dotDone: {
    backgroundColor: colors.systemGreen,
  },
  dotActive: {
    backgroundColor: colors.label,
  },
  stepLabel: {
    ...font,
    fontSize: type.sm,
    color: colors.tertiaryLabel,
  },
  stepLabelActive: {
    color: colors.secondaryLabel,
  },
});
