import { GoogleGenerativeAI } from "@google/generative-ai";
import { AspectRatio } from "../types";

// Ensure API key is present
const apiKey = import.meta.env.VITE_API_KEY;
if (!apiKey) {
  console.error("VITE_API_KEY is missing from the environment variables.");
}

const ai = new GoogleGenerativeAI(apiKey || '');

/**
 * Edits an image using Gemini 2.5 Flash Image model.
 * 
 * @param base64Data Raw base64 string of the image (no data URI prefix)
 * @param mimeType The mime type of the image (e.g., 'image/png')
 * @param prompt The instruction for the edit
 * @param aspectRatio The desired aspect ratio for the output
 * @returns The base64 string of the generated image, or null if failed.
 */
export async function editImageWithGemini(
  base64Data: string,
  mimeType: string,
  prompt: string,
  aspectRatio: AspectRatio = '1:1'
): Promise<string | null> {
  try {
    // Get the generative model
    const model = ai.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Create the content parts
    const imagePart = {
      inlineData: {
        data: base64Data,
        mimeType: mimeType,
      },
    };

    const textPart = {
      text: `${prompt}\n\nIMPORTANT: Please edit this image according to the instructions. Return the edited image with aspect ratio ${aspectRatio}.`,
    };

    // Generate content
    const result = await model.generateContent([textPart, imagePart]);
    const response = result.response;

    // Note: The current Google Generative AI SDK doesn't support image generation directly.
    // This would need a different approach using Imagen or similar API.
    // For now, we'll return null and log a warning.
    console.warn("Image editing is not directly supported by this SDK version.");
    console.log("Response:", response.text());

    return null;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw error;
  }
}