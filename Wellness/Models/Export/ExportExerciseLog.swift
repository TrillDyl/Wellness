import Foundation

nonisolated struct ExportExerciseLog: Codable, Sendable {
    var id: UUID
    var exerciseId: String
    var order: Int
    var sets: [ExportSetLog]
}
