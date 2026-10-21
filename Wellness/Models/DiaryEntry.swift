import Foundation
import SwiftData

/// One note per day. Weight and workout aren't stored here; the day sheet looks them up
/// by date, so a weigh-in logged after writing still shows up next to the note.
@Model
final class DiaryEntry {
    var id: UUID
    var date: Date
    var text: String
    var updatedAt: Date
    /// JPEG, downscaled when picked. Kept outside the main store so lists stay fast.
    @Attribute(.externalStorage) var photo: Data?

    init(date: Date, text: String, photo: Data? = nil) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.text = text
        self.photo = photo
        self.updatedAt = .now
    }
}
