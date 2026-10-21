import Foundation

nonisolated struct ExportData: Codable, Sendable {
    var version: Int = 3
    var exportDate: Date
    var workoutSessions: [ExportWorkoutSession]
    var wellnessEntries: [ExportWellnessEntry]
    var dailyTaskCompletions: [ExportDailyTask]
    /// Added in version 2; older exports don't have it.
    var programOverrides: [String: ExerciseSettings]? = nil
    /// Added in version 3.
    var diaryEntries: [ExportDiaryEntry]? = nil
}
