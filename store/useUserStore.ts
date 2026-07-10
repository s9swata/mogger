import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";

const USERNAME_KEY = "mogger_username";
const CLIENT_ID_KEY = "mogger_client_id";

function makeClientId(): string {
  // Prefer crypto when available (Hermes / modern RN)
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID();
  return `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

type UserState = {
  username: string | null;
  clientId: string | null;
  loaded: boolean;
  loadUsername: () => Promise<void>;
  ensureClientId: () => Promise<string>;
  setUsername: (username: string) => Promise<void>;
  clearUsername: () => Promise<void>;
};

export const useUserStore = create<UserState>((set, get) => ({
  username: null,
  clientId: null,
  loaded: false,

  loadUsername: async () => {
    try {
      const [username, storedId] = await Promise.all([
        AsyncStorage.getItem(USERNAME_KEY),
        AsyncStorage.getItem(CLIENT_ID_KEY),
      ]);
      let clientId = storedId?.trim() || null;
      if (!clientId) {
        clientId = makeClientId();
        await AsyncStorage.setItem(CLIENT_ID_KEY, clientId);
      }
      set({
        username: username?.trim() || null,
        clientId,
        loaded: true,
      });
    } catch {
      set({ loaded: true });
    }
  },

  ensureClientId: async () => {
    const existing = get().clientId;
    if (existing) return existing;
    try {
      const stored = await AsyncStorage.getItem(CLIENT_ID_KEY);
      if (stored?.trim()) {
        set({ clientId: stored.trim() });
        return stored.trim();
      }
    } catch {
      // fall through
    }
    const id = makeClientId();
    set({ clientId: id });
    try {
      await AsyncStorage.setItem(CLIENT_ID_KEY, id);
    } catch {
      // still return in-memory id
    }
    return id;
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
