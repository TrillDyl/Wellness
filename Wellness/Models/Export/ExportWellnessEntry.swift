import Foundation

nonisolated struct ExportWellnessEntry: Codable, Sendable {
    var id: UUID
    var date: Date
    var sleep: Double
    var bodyweight: Double
    var water: Double
    var energy: Int
    var mood: Int
}
