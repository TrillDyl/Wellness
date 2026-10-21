import Foundation

nonisolated struct ExportDiaryEntry: Codable, Sendable {
    var id: UUID
    var date: Date
    var text: String
    var updatedAt: Date
    var photo: Data? = nil
}
