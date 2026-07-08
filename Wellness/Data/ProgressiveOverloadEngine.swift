import Foundation

enum OverloadStatus {
    case new
    case up
    case hold

    var color: String {
        switch self {
        case .new: "gray"
        case .up: "green"
        case .hold: "amber"
        }
    }
}

struct SetTarget {
    let setNumber: Int
    let weight: Double
    let reps: Int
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
                SetTarget(setNumber: setNum, weight: 0, reps: exercise.repRangeMin)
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
                SetTarget(setNumber: setNum, weight: 0, reps: exercise.repRangeMin)
            }
            return OverloadRecommendation(
                status: .new,
                note: "First session — find your working weight",
                targets: targets,
                lastSets: nil
            )
        }

        let lastWeight = sortedSets.first?.weight ?? 0
        let allHitMax = sortedSets.allSatisfy { $0.reps >= exercise.repRangeMax }
        let lowestReps = sortedSets.map(\.reps).min() ?? exercise.repRangeMin

        if allHitMax {
            let newWeight = lastWeight + exercise.weightIncrement
            let targets = (1...sortedSets.count).map { setNum in
                SetTarget(setNumber: setNum, weight: newWeight, reps: exercise.repRangeMin)
            }
            let incrementText = exercise.weightIncrement.truncatingRemainder(dividingBy: 1) == 0
                ? "\(Int(exercise.weightIncrement))"
                : String(format: "%.1f", exercise.weightIncrement)
            return OverloadRecommendation(
                status: .up,
                note: "+\(incrementText)lb — hit \(exercise.repRangeMax) reps on all sets last time!",
                targets: targets,
                lastSets: sortedSets
            )
        } else {
            let targetReps = min(lowestReps + 1, exercise.repRangeMax)
            let targets = (1...sortedSets.count).map { setNum in
                SetTarget(setNumber: setNum, weight: lastWeight, reps: targetReps)
            }
            return OverloadRecommendation(
                status: .hold,
                note: "Same weight — target beating \(lowestReps) reps",
                targets: targets,
                lastSets: sortedSets
            )
        }
    }
}
