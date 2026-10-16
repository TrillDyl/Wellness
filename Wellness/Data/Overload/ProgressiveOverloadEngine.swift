import Foundation

/// Double progression with per-set targets:
/// - hit the top of the rep range → add one increment, reset to the bottom
/// - overshoot the range → jump to the weight your estimated 1RM supports at the bottom
/// - land 2+ reps under the bottom → drop one increment
/// - otherwise → same weight, one more rep
enum ProgressiveOverloadEngine {
    static func calculate(exercise: ExerciseDefinition, lastSets: [LoggedSet]?) -> OverloadRecommendation {
        guard let lastSets, !lastSets.isEmpty, lastSets.contains(where: { $0.weight > 0 }) else {
            return OverloadRecommendation(
                status: .new,
                note: "First session — find your working weight",
                targets: (1...max(exercise.defaultSets, 1)).map {
                    SetTarget(setNumber: $0, weight: 0, reps: exercise.repRangeMin, status: .new)
                },
                lastSets: nil
            )
        }

        // The program decides how many sets; extra rows repeat the last logged set's target.
        let perSet = lastSets.map { target(for: $0, exercise: exercise) }
        let targets = (0..<max(exercise.defaultSets, 1)).map { index in
            let source = perSet[min(index, perSet.count - 1)]
            return SetTarget(setNumber: index + 1, weight: source.weight, reps: source.reps, status: source.status)
        }

        let (status, note) = summary(targets: targets, lastSets: lastSets, exercise: exercise)
        return OverloadRecommendation(status: status, note: note, targets: targets, lastSets: lastSets)
    }

    private static func target(for last: LoggedSet, exercise: ExerciseDefinition) -> (weight: Double, reps: Int, status: SetStatus) {
        let lo = exercise.repRangeMin, hi = exercise.repRangeMax, inc = exercise.weightIncrement

        if last.reps > hi && last.weight > 0 {
            let weight = rebaselinedWeight(lastWeight: last.weight, lastReps: last.reps, targetReps: lo, increment: inc)
            return (weight, lo, .up)
        }
        if last.reps >= hi {
            return (last.weight + inc, lo, .up)
        }
        if last.reps <= lo - 2 && last.weight > inc {
            return (last.weight - inc, lo, .down)
        }
        return (last.weight, max(min(last.reps + 1, hi), lo), .hold)
    }

    private static func summary(targets: [SetTarget], lastSets: [LoggedSet], exercise: ExerciseDefinition) -> (OverloadStatus, String) {
        let inc = format(exercise.weightIncrement)
        let ups = targets.filter { $0.status == .up }
        let downs = targets.filter { $0.status == .down }
        let rebaselined = lastSets.contains { $0.reps > exercise.repRangeMax && $0.weight > 0 }

        if rebaselined {
            return (ups.count == targets.count ? .up : .mixed,
                    "Above the \(exercise.repRangeMin)-\(exercise.repRangeMax) range — weight set from your estimated max")
        }
        if !downs.isEmpty && ups.isEmpty {
            return (.down, "-\(inc)lb on \(setList(downs)) — get back into the \(exercise.repRangeMin)-\(exercise.repRangeMax) range")
        }
        if ups.count == targets.count {
            return (.up, "+\(inc)lb — hit \(exercise.repRangeMax) reps on all sets!")
        }
        if !ups.isEmpty {
            return (.mixed, "+\(inc)lb on \(setList(ups)) — beat the rest")
        }
        let reps = Set(lastSets.map(\.reps))
        return (.hold, reps.count == 1 ? "Same weight — beat \(reps.first!) reps per set" : "Same weights — beat each set's reps")
    }

    /// Epley formula. A single rep is the weight itself.
    static func estimatedOneRepMax(weight: Double, reps: Int) -> Double {
        reps <= 1 ? weight : weight * (1 + Double(reps) / 30)
    }

    /// Epley estimated 1RM, converted back to a working weight for `targetReps`,
    /// rounded down to the exercise's increment and never below a normal +1 increment.
    static func rebaselinedWeight(lastWeight: Double, lastReps: Int, targetReps: Int, increment: Double) -> Double {
        let estimatedMax = estimatedOneRepMax(weight: lastWeight, reps: lastReps)
        let raw = estimatedMax / (1 + Double(targetReps) / 30)
        let rounded = (raw / increment).rounded(.down) * increment
        return max(rounded, lastWeight + increment)
    }

    private static func setList(_ targets: [SetTarget]) -> String {
        targets.map { "S\($0.setNumber)" }.joined(separator: ", ")
    }

    private static func format(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(0...1)))
    }
}
