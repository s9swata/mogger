import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const USERNAME_KEY = "mogger_username";

type UserState = {
  username: string | null;
  loaded: boolean;
  loadUsername: () => Promise<void>;
  setUsername: (username: string) => Promise<void>;
  clearUsername: () => Promise<void>;
};

export const useUserStore = create<UserState>((set) => ({
  username: null,
  loaded: false,

  loadUsername: async () => {
    try {
      const username = await AsyncStorage.getItem(USERNAME_KEY);
      set({ username: username?.trim() || null, loaded: true });
    } catch {
      set({ loaded: true });
    }
  },

  setUsername: async (username) => {
    const trimmed = username.trim().slice(0, 32);
    set({ username: trimmed });
    await AsyncStorage.setItem(USERNAME_KEY, trimmed);
  },

  clearUsername: async () => {
    set({ username: null });
    await AsyncStorage.removeItem(USERNAME_KEY);
  },
}));
