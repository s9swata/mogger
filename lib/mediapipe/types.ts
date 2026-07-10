export type FacialLandmark = {
  x: number;
  y: number;
  z: number;
};

export type FaceData = {
  landmarks: FacialLandmark[];
  faceId?: number;
};

export type FaceDetectionResult = {
  faces: FaceData[];
  imageWidth: number;
  imageHeight: number;
};
