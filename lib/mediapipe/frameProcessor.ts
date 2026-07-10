import type { FaceDetectionResult } from "./types";

let faceLandmarkerInstance: any = null;

export async function initializeFaceLandmarker() {
  if (faceLandmarkerInstance) return faceLandmarkerInstance;

  const { FaceLandmarker, FilesetResolver } = await import(
    /* webpackIgnore: true */
    "@mediapipe/tasks-vision"
  );

  const vision = await FilesetResolver.forVisionTasks(
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
  );
  faceLandmarkerInstance = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    },
    runningMode: "IMAGE",
    numFaces: 1,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false,
  });

  return faceLandmarkerInstance;
}

export async function detectFaceFromImage(
  imageData: any,
  width: number,
  height: number,
): Promise<FaceDetectionResult | null> {
  if (!faceLandmarkerInstance) return null;

  const result = await faceLandmarkerInstance.detect(imageData);
  if (!result.faceLandmarks || result.faceLandmarks.length === 0) return null;

  return {
    faces: result.faceLandmarks.map((landmarks: any) => ({
      landmarks: landmarks.map((lm: any) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
      })),
    })),
    imageWidth: width,
    imageHeight: height,
  };
}
