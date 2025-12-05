export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';

export interface ImageFile {
  data: string; // Base64 string without the prefix for API, or with prefix for display? We will store raw base64 for API.
  mimeType: string;
  previewUrl: string; // Full data URL for img src
}

export enum AppStatus {
  IDLE,
  PROCESSING,
  SUCCESS,
  ERROR
}

export interface EditRequest {
  image: ImageFile;
  prompt: string;
}

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface FaceLandmarks {
  landmarks: Landmark[];
}