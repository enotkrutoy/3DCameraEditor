
import { GoogleGenAI } from "@google/genai";
import { CameraParams, AZIMUTH_MAP, ELEVATION_MAP, DISTANCE_MAP } from "../types";

const snapToNearest = (value: number, options: number[]): number => {
  return options.reduce((prev, curr) => Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev);
};

export const buildCameraPrompt = (params: CameraParams): string => {
  const azimuthSnapped = snapToNearest(params.azimuth, Object.keys(AZIMUTH_MAP).map(Number));
  const elevationSnapped = snapToNearest(params.elevation, Object.keys(ELEVATION_MAP).map(Number));
  const distanceSnapped = snapToNearest(params.distance, Object.keys(DISTANCE_MAP).map(Number));

  const azimuthName = AZIMUTH_MAP[azimuthSnapped];
  const elevationName = ELEVATION_MAP[elevationSnapped];
  const distanceName = DISTANCE_MAP[distanceSnapped];

  return `Describe in detail or recreate (if capable) the main subject of this image from a ${azimuthName}, ${elevationName}, ${distanceName}. Maintain lighting and style.`;
};

export interface GeminiResponse {
  imageUrl: string | null;
  text: string | null;
}

export const editImageWithGemini = async (
  base64Image: string,
  params: CameraParams
): Promise<GeminiResponse> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey || apiKey === "undefined" || apiKey === "") {
    throw new Error("API Key is missing or invalid in environment variables.");
  }

  const ai = new GoogleGenAI({ apiKey });
  const prompt = buildCameraPrompt(params);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: 'image/png',
            },
          },
          { text: prompt },
        ],
      },
    });

    let imageUrl = null;
    let text = response.text || null;
    
    const candidate = response.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    return { imageUrl, text };
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error.message?.includes('429')) {
      throw new Error("Rate limit exceeded (429). The Free Tier model 'gemini-2.5-flash' has limits. Please wait 60 seconds.");
    }
    throw new Error(error.message || "Failed to contact Gemini API.");
  }
};
