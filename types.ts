
export interface CameraParams {
  azimuth: number;
  elevation: number;
  distance: number;
}

export interface GenerationState {
  isGenerating: boolean;
  resultUrl: string | null;
  responseText: string | null;
  error: string | null;
  currentPrompt: string;
}

export const AZIMUTH_MAP: Record<number, string> = {
  0: "front view",
  45: "front-right quarter view",
  90: "right side view",
  135: "back-right quarter view",
  180: "back view",
  225: "back-left quarter view",
  270: "left side view",
  315: "front-left quarter view"
};

export const ELEVATION_MAP: Record<number, string> = {
  "-30": "low-angle shot",
  0: "eye-level shot",
  30: "elevated shot",
  60: "high-angle shot"
};

export const DISTANCE_MAP: Record<number, string> = {
  0.6: "close-up",
  1.0: "medium shot",
  1.4: "wide shot"
};
