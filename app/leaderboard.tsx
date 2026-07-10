import { useCallback, useState } from "react";
import {

  Text,
  View,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,

} from "react-native";
import { useFocusEffect } from "expo-router";
import { colors } from "../theme/colors";
import { font, fonts, type } from "../theme/typography";
import {
  fetchLeaderboard,
  type LeaderboardEntry,
} from "../lib/api/leaderboard";
import { useUserStore } from "../store/useUserStore";
import {
  FloatingTabBar,
  FLOATING_TAB_INSET,
} from "../components/FloatingTabBar";

export default function LeaderboardScreen() {
  const username = useUserStore((s) => s.username);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await fetchLeaderboard(50);
      setEntries(data);
    } catch {
      setError("Could not load leaderboard. Try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={1}>
          Leaderboard
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          Who&apos;s mogging hardest
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.label} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retry} onPress={() => void load()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void load(true)}
              tintColor={colors.label}
            />
          }
          ListEmptyComponent={
            <Text style={styles.empty}>
              No scores yet. Be the first to mog.
            </Text>
          }
          renderItem={({ item }) => {
            const isYou =
              !!username &&
              item.username.toLowerCase() === username.toLowerCase();
            return (
              <View style={[styles.row, isYou && styles.rowYou]}>
                <Text style={styles.rank} numberOfLines={1}>
                  #{item.rank}
                </Text>
                <View style={styles.meta}>
                  <Text style={styles.name} numberOfLines={1}>
                    {item.username}
                    {isYou ? " (you)" : ""}
                  </Text>
                </View>
                <Text style={styles.score} numberOfLines={1}>
                  {Math.round(item.score)}
                </Text>
              </View>
            );
          }}
        />
      )}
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
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
  },
  list: {
    padding: 16,
    gap: 8,
    paddingBottom: FLOATING_TAB_INSET + 16,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.secondarySystemBackground,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 10,
    borderCurve: "continuous",
  },
  rowYou: {
    borderColor: colors.label,
  },
  rank: {
    ...font,
    width: 36,
    fontSize: type.sm,
    color: colors.tertiaryLabel,
  },
  meta: {
    flex: 1,
  },
  name: {
    ...font,
    fontSize: type.md,
    color: colors.label,
  },
  score: {
    ...font,
    fontSize: type.lg,
    color: colors.label,
    minWidth: 36,
    textAlign: "right",
  },
  empty: {
    ...font,
    textAlign: "center",
    color: colors.secondaryLabel,
    marginTop: 48,
    fontSize: type.md,
  },
  error: {
    ...font,
    color: colors.systemRed,
    textAlign: "center",
    fontSize: type.md,
  },
  retry: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.label,
    borderRadius: 10,
  },
  retryText: {
    ...font,
    color: colors.systemBackground,
    fontSize: type.md,
  },
});
