import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo, useState } from "react";
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Mood = "Great" | "Good" | "Okay" | "Bad" | "Terrible";

type MoodEntry = {
  date: string;
  mood: Mood;
  updatedAt: string;
};

const STORAGE_KEY = "mood_entries_v1";

const MOODS: { label: Mood; emoji: string }[] = [
  { label: "Great", emoji: "😄" },
  { label: "Good", emoji: "🙂" },
  { label: "Okay", emoji: "😐" },
  { label: "Bad", emoji: "🙁" },
  { label: "Terrible", emoji: "😞" },
];

function getDateKey(date: Date): string {
  return date.toISOString().split("T")[0];
}

function buildMonthDays(year: number, monthIndex: number): string[] {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const days: string[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    const key = new Date(year, monthIndex, day).toISOString().split("T")[0];
    days.push(key);
  }
  return days;
}

function getMonthLabel(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function getScoreLabel(score: number): string {
  if (score >= 80) return "Excellent Month";
  if (score >= 60) return "Positive Month";
  if (score >= 40) return "Balanced Month";
  return "Needs Attention";
}

function formatDay(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
  });
}

export default function App() {
  const todayKey = getDateKey(new Date());
  const now = new Date();

  const [entries, setEntries] = useState<Record<string, MoodEntry>>({});
  const [screen, setScreen] = useState<"home" | "history">("home");
  const [selectedMonth, setSelectedMonth] = useState({
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
  });
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    async function loadEntries() {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          setEntries(JSON.parse(raw) as Record<string, MoodEntry>);
        }
      } catch (_error) {
        setEntries({});
      }
    }
    void loadEntries();
  }, []);

  async function persist(next: Record<string, MoodEntry>) {
    setEntries(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  async function saveMood(mood: Mood) {
    const next = {
      ...entries,
      [todayKey]: {
        date: todayKey,
        mood,
        updatedAt: new Date().toISOString(),
      },
    };
    await persist(next);
    setSaveMessage(`Saved: ${mood}`);
  }

  const todayEntry = entries[todayKey];

  const monthDays = useMemo(
    () => buildMonthDays(selectedMonth.year, selectedMonth.monthIndex),
    [selectedMonth]
  );

  const monthEntries = useMemo(
    () => monthDays.map((day) => entries[day]).filter(Boolean) as MoodEntry[],
    [entries, monthDays]
  );

  const goodMoodDays = monthEntries.filter(
    (entry) => entry.mood === "Great" || entry.mood === "Good"
  ).length;
  const daysLogged = monthEntries.length;
  const monthlyScore = daysLogged === 0 ? 0 : Math.round((goodMoodDays / daysLogged) * 100);

  function previousMonth() {
    const { year, monthIndex } = selectedMonth;
    if (monthIndex === 0) {
      setSelectedMonth({ year: year - 1, monthIndex: 11 });
      return;
    }
    setSelectedMonth({ year, monthIndex: monthIndex - 1 });
  }

  function nextMonth() {
    const { year, monthIndex } = selectedMonth;
    if (monthIndex === 11) {
      setSelectedMonth({ year: year + 1, monthIndex: 0 });
      return;
    }
    setSelectedMonth({ year, monthIndex: monthIndex + 1 });
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.nav}>
        <TouchableOpacity
          style={[styles.navButton, screen === "home" && styles.navButtonActive]}
          onPress={() => setScreen("home")}
        >
          <Text style={styles.navText}>Today</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.navButton, screen === "history" && styles.navButtonActive]}
          onPress={() => setScreen("history")}
        >
          <Text style={styles.navText}>Monthly History</Text>
        </TouchableOpacity>
      </View>

      {screen === "home" ? (
        <View style={styles.screen}>
          <Text style={styles.title}>How are you feeling today?</Text>
          <Text style={styles.subtitle}>{todayKey}</Text>

          <View style={styles.moodGrid}>
            {MOODS.map((mood) => (
              <TouchableOpacity
                key={mood.label}
                style={[
                  styles.moodButton,
                  todayEntry?.mood === mood.label && styles.moodButtonSelected,
                ]}
                onPress={() => void saveMood(mood.label)}
              >
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <Text style={styles.moodLabel}>{mood.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.statusText}>
            {todayEntry ? `Today's mood: ${todayEntry.mood}` : "No mood selected yet"}
          </Text>
          {saveMessage ? <Text style={styles.savedText}>{saveMessage}</Text> : null}
        </View>
      ) : (
        <View style={styles.screen}>
          <Text style={styles.title}>Monthly Mood History</Text>

          <View style={styles.monthPicker}>
            <TouchableOpacity onPress={previousMonth} style={styles.monthArrow}>
              <Text style={styles.monthArrowText}>{"<"}</Text>
            </TouchableOpacity>
            <Text style={styles.monthLabel}>
              {getMonthLabel(selectedMonth.year, selectedMonth.monthIndex)}
            </Text>
            <TouchableOpacity onPress={nextMonth} style={styles.monthArrow}>
              <Text style={styles.monthArrowText}>{">"}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.scoreCard}>
            <Text style={styles.scoreTitle}>Monthly Score</Text>
            <Text style={styles.scoreValue}>{monthlyScore}%</Text>
            <Text style={styles.scoreLabel}>{getScoreLabel(monthlyScore)}</Text>
            <Text style={styles.scoreMeta}>
              Good days: {goodMoodDays} / Logged days: {daysLogged}
            </Text>
          </View>

          <ScrollView style={styles.historyList}>
            {monthDays.map((day) => {
              const entry = entries[day];
              return (
                <View key={day} style={styles.dayRow}>
                  <Text style={styles.dayText}>{formatDay(day)}</Text>
                  <Text style={styles.dayMood}>{entry ? entry.mood : "No entry"}</Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f7f7fb",
  },
  nav: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  navButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
    backgroundColor: "#e7e7ef",
  },
  navButtonActive: {
    backgroundColor: "#d0d0ff",
  },
  navText: {
    fontWeight: "600",
    color: "#1f1f33",
  },
  screen: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#181825",
  },
  subtitle: {
    marginTop: 4,
    color: "#67677a",
  },
  moodGrid: {
    marginTop: 20,
    gap: 10,
  },
  moodButton: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e2e2ee",
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  moodButtonSelected: {
    borderColor: "#6f6fff",
    backgroundColor: "#f1f1ff",
  },
  moodEmoji: {
    fontSize: 24,
  },
  moodLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1f1f33",
  },
  statusText: {
    marginTop: 20,
    color: "#3b3b4f",
    fontSize: 15,
  },
  savedText: {
    marginTop: 8,
    color: "#186e3d",
    fontWeight: "600",
  },
  monthPicker: {
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#e7e7ef",
    alignItems: "center",
    justifyContent: "center",
  },
  monthArrowText: {
    fontSize: 18,
    color: "#2f2f45",
    fontWeight: "700",
  },
  monthLabel: {
    fontSize: 16,
    color: "#242438",
    fontWeight: "600",
  },
  scoreCard: {
    marginTop: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    borderColor: "#e2e2ee",
    borderWidth: 1,
    padding: 14,
  },
  scoreTitle: {
    color: "#595974",
    fontSize: 13,
  },
  scoreValue: {
    marginTop: 2,
    fontSize: 30,
    fontWeight: "800",
    color: "#232344",
  },
  scoreLabel: {
    marginTop: 2,
    color: "#3b3b5c",
    fontWeight: "600",
  },
  scoreMeta: {
    marginTop: 6,
    color: "#70708a",
    fontSize: 12,
  },
  historyList: {
    marginTop: 14,
    marginBottom: 8,
  },
  dayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#ebebf2",
  },
  dayText: {
    color: "#36364d",
    fontSize: 14,
  },
  dayMood: {
    color: "#202034",
    fontWeight: "600",
  },
});
