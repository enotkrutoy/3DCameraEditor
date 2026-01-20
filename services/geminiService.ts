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

  return `recreate the main subject of this image from a ${azimuthName}, ${elevationName}, ${distanceName}. Ensure the lighting and style remain consistent with the original.`;
};

export const editImageWithGemini = async (
  base64Image: string,
  params: CameraParams
): Promise<string> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey || apiKey === "undefined" || apiKey === "") {
    throw new Error("API Key is not configured properly in Vercel. Please ensure 'API_KEY' environment variable is set in your project settings and trigger a new deployment.");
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

    let resultImageUrl = '';
    
    const candidate = response.candidates?.[0];
    if (candidate?.content?.parts) {
      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          resultImageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }
    }

    if (!resultImageUrl) {
      throw new Error("The model did not return an image. It might have reached a safety filter or provided only text. Try a simpler image or a different angle.");
    }

    return resultImageUrl;
  } catch (error: any) {
    console.error("Gemini Edit Error:", error);
    if (error.message?.includes('429')) {
      throw new Error("Rate limit exceeded. Please wait a moment before trying again.");
    }
    throw new Error(error.message || "Failed to process image with Gemini.");
  }
};