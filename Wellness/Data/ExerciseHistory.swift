import Foundation

/// Looks up what you did last time, across every session.
enum ExerciseHistory {
    /// Newest first. Sessions on the same day are ordered by when they were finished.
    static func newestFirst(_ sessions: [WorkoutSession]) -> [WorkoutSession] {
        sessions.sorted { $0.sortDate > $1.sortDate }
    }

    /// Sets from the most recent session that logged this exercise, whatever day type it was.
    static func lastSets(for exerciseId: String, in sessionsNewestFirst: [WorkoutSession]) -> [LoggedSet]? {
        for session in sessionsNewestFirst {
            if let log = session.exercises.first(where: { $0.exerciseId == exerciseId }), !log.sets.isEmpty {
                return log.sortedSets.map(LoggedSet.init)
            }
        }
        return nil
    }
}
