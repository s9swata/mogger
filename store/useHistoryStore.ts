import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ScanRecord } from "./useFaceStore";

const HISTORY_KEY = "mogger_scan_history";

type HistoryState = {
  records: ScanRecord[];
  loaded: boolean;
  loadHistory: () => Promise<void>;
  addRecord: (record: ScanRecord) => Promise<void>;
  clearHistory: () => Promise<void>;
};

export const useHistoryStore = create<HistoryState>((set, get) => ({
  records: [],
  loaded: false,

  loadHistory: async () => {
    try {
      const raw = await AsyncStorage.getItem(HISTORY_KEY);
      const records: ScanRecord[] = raw ? JSON.parse(raw) : [];
      set({ records, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  addRecord: async (record) => {
    const records = [record, ...get().records].slice(0, 50);
    set({ records });
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  },

  clearHistory: async () => {
    set({ records: [] });
    await AsyncStorage.removeItem(HISTORY_KEY);
  },
}));
