import Foundation
import SwiftData

/// One Dupixent injection. Stored by day; the next one is due a week after the latest.
@Model
final class MedicationDose {
    var id: UUID
    var date: Date
    var loggedAt: Date

    init(date: Date) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.loggedAt = .now
    }
}
