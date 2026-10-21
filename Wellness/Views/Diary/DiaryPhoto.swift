import SwiftUI
import UIKit

enum DiaryPhoto {
    /// Longest edge kept when a photo is picked; plenty for a phone screen, small enough for backups.
    nonisolated static let maxPixels: CGFloat = 1600

    /// Downscales a picked image and re-encodes it as JPEG.
    nonisolated static func prepare(_ data: Data) async -> Data? {
        guard let image = UIImage(data: data) else { return nil }
        let scale = min(1, maxPixels / max(image.size.width, image.size.height))
        let size = CGSize(width: image.size.width * scale, height: image.size.height * scale)
        let resized = await image.byPreparingThumbnail(ofSize: size) ?? image
        return resized.jpegData(compressionQuality: 0.8)
    }
}

/// Decodes a stored diary photo off the main thread, so typing next to it stays smooth.
struct DiaryPhotoImage: View {
    let data: Data
    /// Longest edge to decode at, in points; the list uses small thumbnails.
    var targetSize: CGFloat = DiaryPhoto.maxPixels
    var contentMode: ContentMode = .fill

    @State private var image: UIImage?
    @Environment(\.displayScale) private var displayScale

    var body: some View {
        // Filling inside an overlay keeps the image from widening whatever frame it sits in.
        Color.clear
            .overlay {
                if let image {
                    Image(uiImage: image)
                        .resizable()
                        .aspectRatio(contentMode: contentMode)
                } else if contentMode == .fill {
                    AppTheme.cardBackgroundLighter
                }
            }
            .clipped()
        .task(id: data) {
            guard let full = UIImage(data: data) else { return }
            let pixels = targetSize * displayScale
            let scale = min(1, pixels / max(full.size.width, full.size.height))
            image = await full.byPreparingThumbnail(ofSize: CGSize(width: full.size.width * scale, height: full.size.height * scale)) ?? full
        }
        .accessibilityLabel("Diary photo")
    }
}
