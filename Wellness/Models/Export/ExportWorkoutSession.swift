import Foundation

nonisolated struct ExportWorkoutSession: Codable, Sendable {
    var id: UUID
    var date: Date
    var dayType: String
    var completedAt: Date?
    var exercises: [ExportExerciseLog]
}
