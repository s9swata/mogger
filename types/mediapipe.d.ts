declare module "@mediapipe/tasks-vision" {
  export class FaceLandmarker {
    static createFromOptions(
      vision: FilesetResolver,
      options: FaceLandmarkerOptions,
    ): Promise<FaceLandmarker>;

    detect(image: any): FaceLandmarkerResult;
  }

  export class FilesetResolver {
    static forVisionTasks(path: string): Promise<FilesetResolver>;
  }

  interface FaceLandmarkerOptions {
    baseOptions: {
      modelAssetPath: string;
    };
    runningMode: "IMAGE" | "VIDEO" | "LIVE_STREAM";
    numFaces: number;
    outputFaceBlendshapes: boolean;
    outputFacialTransformationMatrixes: boolean;
  }

  interface FaceLandmarkerResult {
    faceLandmarks: Array<
      Array<{
        x: number;
        y: number;
        z: number;
      }>
    >;
  }
}
