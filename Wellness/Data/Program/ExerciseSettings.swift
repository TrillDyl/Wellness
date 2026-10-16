import Foundation

/// Your edits to one exercise's programming. Unset fields keep the default.
nonisolated struct ExerciseSettings: Codable, Equatable, Sendable {
    var sets: Int?
    var repMin: Int?
    var repMax: Int?
    var increment: Double?
    var restSeconds: Int?

    var isEmpty: Bool {
        sets == nil && repMin == nil && repMax == nil && increment == nil && restSeconds == nil
    }
}
