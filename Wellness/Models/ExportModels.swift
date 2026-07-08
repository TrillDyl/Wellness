import Foundation

struct ExportData: Codable {
    var version: Int = 1
    var exportDate: Date
    var workoutSessions: [ExportWorkoutSession]
    var wellnessEntries: [ExportWellnessEntry]
    var dailyTaskCompletions: [ExportDailyTask]
}

struct ExportWorkoutSession: Codable {
    var id: UUID
    var date: Date
    var dayType: String
    var completedAt: Date?
    var exercises: [ExportExerciseLog]
}

struct ExportExerciseLog: Codable {
    var id: UUID
    var exerciseId: String
    var order: Int
    var sets: [ExportSetLog]
}

struct ExportSetLog: Codable {
    var id: UUID
    var setNumber: Int
    var weight: Double
    var reps: Int
}

struct ExportWellnessEntry: Codable {
    var id: UUID
    var date: Date
    var sleep: Double
    var bodyweight: Double
    var water: Double
    var energy: Int
    var mood: Int
}

struct ExportDailyTask: Codable {
    var id: UUID
    var date: Date
    var taskId: String
}
