import { useEffect, useRef } from "react";
import {

  Text,
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,

} from "react-native";
import { useRouter } from "expo-router";
import Markdown from "react-native-markdown-display";
import { colors } from "../theme/colors";
import { font, fonts, markdownStyles, type } from "../theme/typography";
import { useFaceStore } from "../store/useFaceStore";
import { fetchTips } from "../lib/api/tips";
import {
  FloatingTabBar,
  FLOATING_TAB_INSET,
} from "../components/FloatingTabBar";

function tipAreaLabel(area: string): string {
  const map: Record<string, string> = {
    balance: "Balance",
    jaw: "Jaw & neck",
    features: "Features",
    face_shape: "Face shape",
    symmetry: "Balance",
    proportions: "Proportions",
  };
  return map[area] ?? area.charAt(0).toUpperCase() + area.slice(1);
}

export default function TipsScreen() {
  const router = useRouter();
  const lastMetrics = useFaceStore((s) => s.lastMetrics);
  const tips = useFaceStore((s) => s.tips);
  const tipsLoading = useFaceStore((s) => s.tipsLoading);
  const tipsError = useFaceStore((s) => s.tipsError);
  const setTips = useFaceStore((s) => s.setTips);
  const setTipsLoading = useFaceStore((s) => s.setTipsLoading);
  const setTipsError = useFaceStore((s) => s.setTipsError);

  const fetchedFor = useRef<string | null>(null);

  useEffect(() => {
    if (!lastMetrics) return;

    const key = [
      lastMetrics.symmetry.overall.toFixed(3),
      lastMetrics.faceShape.shape,
      lastMetrics.proportions.midfaceRatio.toFixed(3),
    ].join("|");

    if (fetchedFor.current === key && tips.length > 0) return;
    fetchedFor.current = key;

    let cancelled = false;
    setTipsLoading(true);
    setTipsError(null);

    void (async () => {
      try {
        const data = await fetchTips(lastMetrics);
        if (!cancelled) setTips(data.tips ?? []);
      } catch {
        if (!cancelled) {
          setTipsError("Tips unavailable right now.");
          setTips([]);
        }
      } finally {
        if (!cancelled) setTipsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lastMetrics, setTips, setTipsError, setTipsLoading, tips.length]);

  if (!lastMetrics) {
    return (
      <View style={styles.center}>
        <Text style={styles.empty}>No scan to tip from yet.</Text>
        <Pressable style={styles.button} onPress={() => router.replace("/capture")}>
          <Text style={styles.buttonText}>New Scan</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>← Back</Text>
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          Looksmax
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          Friendly tips to glow up
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        {tipsLoading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.label} />
            <Text style={styles.loadingText}>Cooking up tips…</Text>
          </View>
        ) : tipsError ? (
          <Text style={styles.error}>{tipsError}</Text>
        ) : tips.length === 0 ? (
          <Text style={styles.empty}>No tips this round.</Text>
        ) : (
          tips.map((tip, i) => (
            <View key={`${tip.area}-${i}`} style={styles.tipCard}>
              <View style={styles.tipHeader}>
                <Text style={styles.tipArea} numberOfLines={1}>
                  {tipAreaLabel(tip.area)}
                </Text>
                {tip.priority === "high" ? (
                  <Text style={styles.tipPriority} numberOfLines={1}>
                    High impact
                  </Text>
                ) : null}
              </View>
              <Markdown style={markdownStyles}>{tip.tip}</Markdown>
            </View>
          ))
        )}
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
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 14,
    gap: 4,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  back: {
    ...font,
    color: colors.secondaryLabel,
    fontSize: type.md,
    marginBottom: 6,
  },
  title: {
    fontFamily: fonts.body,
    fontSize: type.hero,
    color: colors.label,
    letterSpacing: 0.5,
  },
  subtitle: {
    ...font,
    fontSize: type.sm,
    color: colors.secondaryLabel,
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
    gap: 12,
    paddingBottom: FLOATING_TAB_INSET + 16,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.systemBackground,
    padding: 24,
    gap: 16,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 24,
    justifyContent: "center",
  },
  loadingText: {
    ...font,
    fontSize: type.md,
    color: colors.secondaryLabel,
  },
  tipCard: {
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    borderCurve: "continuous",
  },
  tipHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  tipArea: {
    ...font,
    fontSize: type.md,
    color: colors.label,
    textTransform: "capitalize",
    flex: 1,
  },
  tipPriority: {
    ...font,
    fontSize: type.xs,
    color: colors.systemOrange,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  empty: {
    ...font,
    textAlign: "center",
    color: colors.secondaryLabel,
    fontSize: type.md,
    marginTop: 24,
  },
  error: {
    ...font,
    color: colors.systemRed,
    textAlign: "center",
    fontSize: type.md,
    marginTop: 24,
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: colors.label,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: {
    ...font,
    fontSize: type.md,
    color: colors.systemBackground,
  },
});
