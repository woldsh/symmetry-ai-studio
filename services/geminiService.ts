import Replicate from "replicate";
import { AspectRatio } from "../types";

// Ensure API token is present
const apiToken = import.meta.env.VITE_REPLICATE_API_TOKEN;
if (!apiToken) {
  console.error("VITE_REPLICATE_API_TOKEN is missing from the environment variables.");
}

const replicate = new Replicate({
  auth: apiToken || '',
});

/**
 * Edits an image using Replicate's AI models.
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
    // Convert base64 to data URI for Replicate
    const imageDataUri = `data:${mimeType};base64,${base64Data}`;

    // Determine which model to use based on the prompt
    const isBackgroundEdit = prompt.toLowerCase().includes('background');
    const isFaceEdit = prompt.toLowerCase().includes('face') ||
      prompt.toLowerCase().includes('symmetry') ||
      prompt.toLowerCase().includes('nose') ||
      prompt.toLowerCase().includes('eyes') ||
      prompt.toLowerCase().includes('skin');

    let output;

    if (isFaceEdit) {
      // Use GFPGAN for face enhancement and editing
      console.log("Using GFPGAN for face editing...");
      output = await replicate.run(
        "tencentarc/gfpgan:9283608cc6b7be6b65a8e44983db012355fde4132009bf99d976b2f0896856a3",
        {
          input: {
            img: imageDataUri,
            version: "v1.4",
            scale: 2,
          }
        }
      );
    } else if (isBackgroundEdit) {
      // Use background removal/editing model
      console.log("Using background editing...");
      output = await replicate.run(
        "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
        {
          input: {
            image: imageDataUri,
          }
        }
      );
    } else {
      // Use InstantID or Stable Diffusion for general edits
      console.log("Using Stable Diffusion for image editing...");
      output = await replicate.run(
        "stability-ai/sdxl:39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
        {
          input: {
            image: imageDataUri,
            prompt: prompt,
            negative_prompt: "ugly, deformed, noisy, blurry, distorted",
            num_inference_steps: 25,
            guidance_scale: 7.5,
          }
        }
      );
    }

    // Handle the response
    if (output) {
      let imageUrl: string;

      // Output can be a string URL or an array of URLs
      if (Array.isArray(output)) {
        imageUrl = output[0];
      } else if (typeof output === 'string') {
        imageUrl = output;
      } else {
        console.error("Unexpected output format:", output);
        return null;
      }

      // Fetch the image from the URL and convert to base64
      const response = await fetch(imageUrl);
      const blob = await response.blob();

      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64String = reader.result as string;
          // Extract just the base64 data (remove data URI prefix)
          const base64Data = base64String.split(',')[1];
          resolve(base64Data);
        };
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }

    console.warn("No image data returned from Replicate.");
    return null;
  } catch (error) {
    console.error("Error calling Replicate API:", error);
    throw error;
  }
}