import Foundation
import SwiftData

@Model
final class WorkoutSession {
    var id: UUID
    var date: Date
    var dayType: String
    var completedAt: Date?

    @Relationship(deleteRule: .cascade, inverse: \ExerciseLog.session)
    var exercises: [ExerciseLog]

    init(date: Date, dayType: String) {
        self.id = UUID()
        self.date = Calendar.current.startOfDay(for: date)
        self.dayType = dayType
        self.completedAt = nil
        self.exercises = []
    }
}
