import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";
import { FaceLandmarks } from "../types";

let faceLandmarker: FaceLandmarker | null = null;

export async function initializeFaceLandmarker(): Promise<void> {
  if (faceLandmarker) return;

  try {
    const filesetResolver = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`,
        delegate: "CPU"
      },
      outputFaceBlendshapes: false,
      runningMode: "IMAGE",
      numFaces: 1
    });
    console.log("Face Landmarker loaded successfully");
  } catch (error) {
    console.error("Error initializing Face Landmarker:", error);
    throw error;
  }
}

export async function detectLandmarks(imageElement: HTMLImageElement): Promise<FaceLandmarks | null> {
  if (!faceLandmarker) {
    console.warn("Face Landmarker not initialized. Call initializeFaceLandmarker first.");
    return null;
  }

  try {
    // FaceLandmarker expects an HTMLImageElement
    const result = faceLandmarker.detect(imageElement);
    if (result.faceLandmarks && result.faceLandmarks.length > 0) {
      return { landmarks: result.faceLandmarks[0] };
    }
    return null;
  } catch (error) {
    console.error("Error detecting landmarks:", error);
    return null;
  }
}

// Helper to determine which feature was clicked based on landmarks
// Indices based on standard MediaPipe Face Mesh
export const FEATURE_INDICES = {
  nose: [1, 4, 168, 195, 5, 4, 276, 283, 440], // Tip and bridge
  leftEye: [468, 473, 263, 362, 386, 374], // Iris and contour
  rightEye: [473, 468, 33, 133, 159, 145], // Iris and contour
  lips: [61, 291, 0, 17, 13, 14, 78, 308], // Mouth center and corners
  leftEyebrow: [70, 63, 105, 66, 107],
  rightEyebrow: [336, 296, 334, 293, 300]
};

export type FeatureName = 'nose' | 'eyes' | 'lips' | 'eyebrows' | 'face';

export function getClickedFeature(
  x: number, // Normalized coordinates 0-1
  y: number, 
  landmarks: FaceLandmarks
): FeatureName | null {
  const points = landmarks.landmarks;
  
  // Calculate average center for features to quickly check distance
  const getCenter = (indices: number[]) => {
    let sumX = 0, sumY = 0;
    indices.forEach(i => {
      sumX += points[i].x;
      sumY += points[i].y;
    });
    return { x: sumX / indices.length, y: sumY / indices.length };
  };

  const noseCenter = getCenter([1]);
  const leftEyeCenter = getCenter([468]);
  const rightEyeCenter = getCenter([473]);
  const lipsCenter = getCenter([13, 14]);
  
  const dist = (p1: {x: number, y: number}, p2: {x: number, y: number}) => 
    Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

  // Thresholds (normalized distance)
  const THRESHOLD = 0.08;

  if (dist({x, y}, noseCenter) < THRESHOLD) return 'nose';
  if (dist({x, y}, leftEyeCenter) < THRESHOLD) return 'eyes';
  if (dist({x, y}, rightEyeCenter) < THRESHOLD) return 'eyes';
  if (dist({x, y}, lipsCenter) < THRESHOLD) return 'lips';
  
  // Check if click is generally on the face (using silhouette indices or just bounds)
  // Simple check: is it close to the center of the head?
  // Head center approx index 1 (nose)
  if (dist({x, y}, noseCenter) < 0.3) return 'face';

  return null;
}