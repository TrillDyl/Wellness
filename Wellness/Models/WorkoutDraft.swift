import Foundation

/// Snapshot of an in-progress workout, saved on every change so it survives the
/// app being closed. Kept out of SwiftData so unfinished sessions never reach
/// History, PRs, or the overload engine.
struct WorkoutDraft: Codable, Equatable {
    static let storageKey = "workoutDraft"

    struct ExerciseState: Codable, Equatable {
        var exerciseId: String
        var weights: [Double]
        var reps: [Int]
        var done: [Bool]
    }

    var dayType: DayType
    var startedAt: Date
    var exercises: [ExerciseState]
    var restEndDate: Date?
    var restTotal: Int

    var hasProgress: Bool {
        exercises.contains { $0.done.contains(true) }
    }

    /// Drafts older than this are treated as abandoned.
    var isStale: Bool {
        Date.now.timeIntervalSince(startedAt) > 12 * 60 * 60
    }

    static func decode(_ data: Data?) -> WorkoutDraft? {
        guard let data else { return nil }
        return try? JSONDecoder().decode(WorkoutDraft.self, from: data)
    }

    func encoded() -> Data? {
        try? JSONEncoder().encode(self)
    }
}
