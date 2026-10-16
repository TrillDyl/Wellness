import Foundation

enum OverloadStatus {
    case new
    case up
    case hold
    case mixed

    var color: String {
        switch self {
        case .new: "gray"
        case .up: "green"
        case .hold: "amber"
        case .mixed: "green"
        }
    }
}

enum SetStatus {
    case new
    case up
    case hold
}

struct SetTarget {
    let setNumber: Int
    let weight: Double
    let reps: Int
    let status: SetStatus
}

struct OverloadRecommendation {
    let status: OverloadStatus
    let note: String
    let targets: [SetTarget]
    let lastSets: [SetLog]?
}

enum ProgressiveOverloadEngine {
    static func calculate(
        exercise: ExerciseDefinition,
        lastExerciseLog: ExerciseLog?
    ) -> OverloadRecommendation {
        guard let lastLog = lastExerciseLog else {
            let targets = (1...exercise.defaultSets).map { setNum in
                SetTarget(setNumber: setNum, weight: 0, reps: exercise.repRangeMin, status: .new)
            }
            return OverloadRecommendation(
                status: .new,
                note: "First session — find your working weight",
                targets: targets,
                lastSets: nil
            )
        }

        let sortedSets = lastLog.sortedSets
        guard !sortedSets.isEmpty else {
            let targets = (1...exercise.defaultSets).map { setNum in
                SetTarget(setNumber: setNum, weight: 0, reps: exercise.repRangeMin, status: .new)
            }
            return OverloadRecommendation(
                status: .new,
                note: "First session — find your working weight",
                targets: targets,
                lastSets: nil
            )
        }

        let numSets = sortedSets.count
        var targets: [SetTarget] = []
        var upsCount = 0
        var holdsCount = 0
        var rebaselinedCount = 0

        for i in 0..<numSets {
            let lastSet = sortedSets[i]
            let lastWeight = lastSet.weight
            let lastReps = lastSet.reps

            if lastReps > exercise.repRangeMax && lastWeight > 0 {
                // Overshot the range (e.g. after rep ranges were lowered) — jump straight to
                // the weight the estimated 1RM supports at the bottom of the range.
                let newWeight = rebaselinedWeight(
                    lastWeight: lastWeight,
                    lastReps: lastReps,
                    targetReps: exercise.repRangeMin,
                    increment: exercise.weightIncrement
                )
                targets.append(SetTarget(
                    setNumber: i + 1,
                    weight: newWeight,
                    reps: exercise.repRangeMin,
                    status: .up
                ))
                upsCount += 1
                rebaselinedCount += 1
            } else if lastReps >= exercise.repRangeMax {
                let newWeight = lastWeight + exercise.weightIncrement
                targets.append(SetTarget(
                    setNumber: i + 1,
                    weight: newWeight,
                    reps: exercise.repRangeMin,
                    status: .up
                ))
                upsCount += 1
            } else {
                let targetReps = min(lastReps + 1, exercise.repRangeMax)
                targets.append(SetTarget(
                    setNumber: i + 1,
                    weight: lastWeight,
                    reps: targetReps,
                    status: .hold
                ))
                holdsCount += 1
            }
        }

        let overallStatus: OverloadStatus
        let note: String

        if rebaselinedCount > 0 {
            overallStatus = upsCount == numSets ? .up : .mixed
            note = "Above the \(exercise.repRangeMin)-\(exercise.repRangeMax) range — weight set from your estimated max"
        } else if upsCount == numSets {
            overallStatus = .up
            let incrementText = formatNumber(exercise.weightIncrement)
            note = "+\(incrementText)lb — hit \(exercise.repRangeMax) reps on all sets!"
        } else if upsCount > 0 {
            overallStatus = .mixed
            let upSetNums = targets.filter { $0.status == .up }.map { "S\($0.setNumber)" }
            let incrementText = formatNumber(exercise.weightIncrement)
            note = "+\(incrementText)lb on \(upSetNums.joined(separator: ", ")) — beat the rest"
        } else {
            overallStatus = .hold
            let minReps = sortedSets.map(\.reps).min() ?? exercise.repRangeMin
            let maxReps = sortedSets.map(\.reps).max() ?? exercise.repRangeMin
            if minReps == maxReps {
                note = "Same weight — beat \(minReps) reps per set"
            } else {
                note = "Same weights — beat each set's reps"
            }
        }

        return OverloadRecommendation(
            status: overallStatus,
            note: note,
            targets: targets,
            lastSets: sortedSets
        )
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

    private static func formatNumber(_ value: Double) -> String {
        value.truncatingRemainder(dividingBy: 1) == 0
            ? "\(Int(value))"
            : String(format: "%.1f", value)
    }
}
