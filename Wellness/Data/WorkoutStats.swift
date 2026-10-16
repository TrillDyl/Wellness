import Foundation

/// Derived numbers for logged sessions: volume, best sets, and PRs.
enum WorkoutStats {
    static func volume(of session: WorkoutSession) -> Double {
        session.exercises.reduce(0) { total, log in
            total + log.sets.reduce(0) { $0 + $1.weight * Double($1.reps) }
        }
    }

    static func setCount(of session: WorkoutSession) -> Int {
        session.exercises.reduce(0) { $0 + $1.sets.count }
    }

    static func bestEstimatedMax(in log: ExerciseLog) -> Double {
        log.sets
            .filter { $0.weight > 0 && $0.reps > 0 }
            .map { ProgressiveOverloadEngine.estimatedOneRepMax(weight: $0.weight, reps: $0.reps) }
            .max() ?? 0
    }

    /// Exercise IDs whose best estimated 1RM in `session` beat every earlier session.
    /// A lift's first-ever session doesn't count as a PR.
    static func personalRecords(in session: WorkoutSession, history: [WorkoutSession]) -> Set<String> {
        let earlier = history.filter { $0.sortDate < session.sortDate }
        var records = Set<String>()
        for log in session.exercises {
            let current = bestEstimatedMax(in: log)
            guard current > 0 else { continue }
            let previousBest = earlier
                .flatMap { $0.exercises.filter { $0.exerciseId == log.exerciseId } }
                .map(bestEstimatedMax(in:))
                .max()
            if let previousBest, previousBest > 0, current > previousBest {
                records.insert(log.exerciseId)
            }
        }
        return records
    }

    /// PR count for every session in one oldest-to-newest pass (same rules as `personalRecords`).
    static func prCounts(_ sessions: [WorkoutSession]) -> [UUID: Int] {
        var best: [String: Double] = [:]
        var counts: [UUID: Int] = [:]
        // Same-day sessions share a start-of-day `date`; finish time keeps them in order.
        for session in sessions.sorted(by: { $0.sortDate < $1.sortDate }) {
            var sessionBest: [String: Double] = [:]
            for log in session.exercises {
                sessionBest[log.exerciseId] = max(sessionBest[log.exerciseId] ?? 0, bestEstimatedMax(in: log))
            }
            var count = 0
            for (id, value) in sessionBest where value > 0 {
                if let previous = best[id], previous > 0, value > previous { count += 1 }
                best[id] = max(best[id] ?? 0, value)
            }
            counts[session.id] = count
        }
        return counts
    }

    static func formatWeight(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(0...1)))
    }

    static func formatVolume(_ value: Double) -> String {
        value >= 10_000
            ? (value / 1000).formatted(.number.precision(.fractionLength(1))) + "k"
            : value.formatted(.number.precision(.fractionLength(0)))
    }
}
