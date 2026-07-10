import { create } from "zustand";
import type { FaceMetrics } from "../lib/geometry/index";
import type { FaceDetectionResult } from "../lib/mediapipe/types";
import type { Tip } from "../lib/api/tips";

export type ScanRecord = {
  id: string;
  timestamp: number;
  metrics: FaceMetrics;
  imageUri?: string;
};

export type OutputOrientationMode = "preview" | "device";

type FaceState = {
  isScanning: boolean;
  lastImageUri: string | null;
  lastImageOrientation: string | null;
  lastResult: FaceDetectionResult | null;
  lastMetrics: FaceMetrics | null;
  tips: Tip[];
  tipsLoading: boolean;
  tipsError: string | null;
  error: string | null;
  history: ScanRecord[];
  /** How photo files are oriented relative to the screen */
  outputOrientationMode: OutputOrientationMode;

  setScanning: (scanning: boolean) => void;
  setLastImageUri: (uri: string | null) => void;
  setLastImageOrientation: (orientation: string | null) => void;
  setLastResult: (result: FaceDetectionResult | null) => void;
  setLastMetrics: (metrics: FaceMetrics | null) => void;
  setTips: (tips: Tip[]) => void;
  setTipsLoading: (loading: boolean) => void;
  setTipsError: (error: string | null) => void;
  setError: (error: string | null) => void;
  setOutputOrientationMode: (mode: OutputOrientationMode) => void;
  addToHistory: (record: ScanRecord) => void;
  clearSession: () => void;
};

export const useFaceStore = create<FaceState>((set) => ({
  isScanning: false,
  lastImageUri: null,
  lastImageOrientation: null,
  lastResult: null,
  lastMetrics: null,
  tips: [],
  tipsLoading: false,
  tipsError: null,
  error: null,
  history: [],
  outputOrientationMode: "preview",

  setScanning: (scanning) => set({ isScanning: scanning }),
  setLastImageUri: (uri) => set({ lastImageUri: uri }),
  setLastImageOrientation: (orientation) =>
    set({ lastImageOrientation: orientation }),
  setLastResult: (result) => set({ lastResult: result }),
  setLastMetrics: (metrics) => set({ lastMetrics: metrics }),
  setTips: (tips) => set({ tips }),
  setTipsLoading: (tipsLoading) => set({ tipsLoading }),
  setTipsError: (tipsError) => set({ tipsError }),
  setError: (error) => set({ error }),
  setOutputOrientationMode: (mode) => set({ outputOrientationMode: mode }),
  addToHistory: (record) =>
    set((state) => ({ history: [record, ...state.history].slice(0, 50) })),
  clearSession: () =>
    set({
      lastImageUri: null,
      lastImageOrientation: null,
      lastResult: null,
      lastMetrics: null,
      tips: [],
      tipsLoading: false,
      tipsError: null,
      error: null,
      isScanning: false,
    }),
}));
