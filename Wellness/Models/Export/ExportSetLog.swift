import Foundation

nonisolated struct ExportSetLog: Codable, Sendable {
    var id: UUID
    var setNumber: Int
    var weight: Double
    var reps: Int
}
