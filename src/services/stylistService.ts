import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface OutfitSuggestion {
  type: 'Casual' | 'Business' | 'Night Out';
  description: string;
  imagePrompt: string;
  imageUrl?: string;
}

export interface StylingAnalysis {
  itemDescription: string;
  colorPalette: string[];
  styleNotes: string;
  outfits: OutfitSuggestion[];
}

export async function analyzeItem(base64Image: string, mimeType: string): Promise<StylingAnalysis> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: mimeType,
            },
          },
          {
            text: `Analyze this clothing item and suggest 3 complete outfits: Casual, Business, and Night Out. 
            For each outfit, provide:
            1. A description of the full outfit.
            2. A specific prompt for an image generation model to create a "flat-lay" style image of this outfit. The prompt should include the original item described accurately.
            
            Return the result as a JSON object with this structure:
            {
              "itemDescription": "detailed description of the uploaded item",
              "colorPalette": ["hex1", "hex2", ...],
              "styleNotes": "general style advice",
              "outfits": [
                {
                  "type": "Casual",
                  "description": "...",
                  "imagePrompt": "A professional flat-lay photograph on a neutral background featuring [itemDescription] paired with [other items]..."
                },
                ...
              ]
            }`,
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
    },
  });

  return JSON.parse(response.text);
}

export async function generateOutfitImage(prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        {
          text: prompt + " Clean studio lighting, high resolution, professional fashion flat-lay photography.",
        },
      ],
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1",
      },
    },
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  throw new Error("No image generated");
}
