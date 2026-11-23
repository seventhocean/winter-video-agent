import Foundation
import AVFoundation
import Vision
import CoreImage

guard CommandLine.arguments.count >= 3 else {
    fputs("Usage: swift tools/matte.swift <input.mp4> <output_matte.mp4>\n", stderr)
    exit(1)
}

let inputURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outputURL = URL(fileURLWithPath: CommandLine.arguments[2])

try? FileManager.default.removeItem(at: outputURL)

let asset = AVURLAsset(url: inputURL)
guard let videoTrack = asset.tracks(withMediaType: .video).first else {
    fputs("Error: No video track found in \(inputURL.path)\n", stderr)
    exit(1)
}

let naturalSize = videoTrack.naturalSize
let width = Int(naturalSize.width)
let height = Int(naturalSize.height)

let reader = try AVAssetReader(asset: asset)
let readerOutput = AVAssetReaderTrackOutput(
    track: videoTrack,
    outputSettings: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
)
reader.add(readerOutput)

let writer = try AVAssetWriter(outputURL: outputURL, fileType: .mp4)
let writerInput = AVAssetWriterInput(
    mediaType: .video,
    outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: width,
        AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 8_000_000]
    ]
)
writerInput.expectsMediaDataInRealTime = false

let adaptor = AVAssetWriterInputPixelBufferAdaptor(
    assetWriterInput: writerInput,
    sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height
    ]
)
writer.add(writerInput)

reader.startReading()
writer.startWriting()
writer.startSession(atSourceTime: .zero)

let ciContext = CIContext()
let request = VNGeneratePersonSegmentationRequest()
request.qualityLevel = .accurate
request.outputPixelFormat = kCVPixelFormatType_OneComponent8

var frameCount = 0
while let sampleBuffer = readerOutput.copyNextSampleBuffer() {
    autoreleasepool {
        guard let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) else { return }
        let pts = CMSampleBufferGetPresentationTimeStamp(sampleBuffer)

        let handler = VNImageRequestHandler(cvPixelBuffer: pixelBuffer, options: [:])
        try? handler.perform([request])

        guard let maskBuffer = request.results?.first?.pixelBuffer else { return }
        let maskCI = CIImage(cvPixelBuffer: maskBuffer)
        let scaledMask = maskCI.transformed(
            by: CGAffineTransform(
                scaleX: CGFloat(width) / maskCI.extent.width,
                y: CGFloat(height) / maskCI.extent.height
            )
        )

        var outBuffer: CVPixelBuffer?
        guard let pool = adaptor.pixelBufferPool else { return }
        CVPixelBufferPoolCreatePixelBuffer(nil, pool, &outBuffer)
        guard let dst = outBuffer else { return }

        ciContext.render(scaledMask, to: dst)

        while !writerInput.isReadyForMoreMediaData {
            Thread.sleep(forTimeInterval: 0.005)
        }
        adaptor.append(dst, withPresentationTime: pts)
        frameCount += 1
    }
}

writerInput.markAsFinished()
let sem = DispatchSemaphore(value: 0)
writer.finishWriting { sem.signal() }
sem.wait()
print("Generated person matte: \(frameCount) frames -> \(outputURL.path)")
