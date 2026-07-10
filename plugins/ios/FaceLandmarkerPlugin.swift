import Foundation
import Vision
import VisionCamera

@objc(FaceLandmarkerPlugin)
class FaceLandmarkerPlugin: FrameProcessorPlugin {

  private let faceLandmarker = FaceLandmarker()

  override func callback(_ frame: Frame, withArguments arguments: [AnyHashable: Any]?) -> Any? {
    guard let imageBuffer = frame.buffer else { return nil }

    let request = VNDetectFaceLandmarksRequest { [weak self] request, error in
      // handled below
    }

    let handler = VNImageRequestHandler(
      cvPixelBuffer: imageBuffer,
      orientation: .up,
      options: [:]
    )

    do {
      try handler.perform([request])
    } catch {
      return nil
    }

    guard let results = request.results as? [VNFaceObservation] else { return nil }

    return serializeResults(results, width: frame.width, height: frame.height)
  }

  private func serializeResults(
    _ observations: [VNFaceObservation],
    width: Int,
    height: Int
  ) -> [String: Any] {
    let faces: [[String: Any]] = observations.map { face in
      guard let landmarks = face.landmarks else {
        return ["landmarks": []]
      }

      var allLandmarks: [[String: Double]] = []

      let regions: [VNFaceLandmarkRegion2D?] = [
        landmarks.leftEye,
        landmarks.rightEye,
        landmarks.leftEyebrow,
        landmarks.rightEyebrow,
        landmarks.nose,
        landmarks.noseCrest,
        landmarks.medianLine,
        landmarks.faceContour,
        landmarks.outerLips,
        landmarks.innerLips,
      ]

      for region in regions {
        guard let points = region?.normalizedPoints else { continue }
        for point in points {
          allLandmarks.append([
            "x": Double(point.x),
            "y": Double(point.y),
            "z": 0.0
          ])
        }
      }

      return ["landmarks": allLandmarks]
    }

    return [
      "faces": faces,
      "imageWidth": width,
      "imageHeight": height
    ]
  }
}
