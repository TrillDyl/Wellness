import Foundation

nonisolated struct ExportMedicationDose: Codable, Sendable {
    var id: UUID
    var date: Date
    var loggedAt: Date
}
