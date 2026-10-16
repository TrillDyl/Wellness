import Foundation

nonisolated struct ExportDailyTask: Codable, Sendable {
    var id: UUID
    var date: Date
    var taskId: String
}
