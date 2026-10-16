import Testing
@testable import Wellness

@MainActor
struct ProgressiveOverloadEngineTests {
    /// 3×5-8, +5 lb — like lat pulldown.
    private let exercise = ExerciseDefinition(
        id: "test", name: "Test Lift", category: .pull, defaultSets: 3,
        repRangeMin: 5, repRangeMax: 8, weightIncrement: 5, notes: ""
    )

    private func sets(_ pairs: (Double, Int)...) -> [LoggedSet] {
        pairs.map { LoggedSet(weight: $0.0, reps: $0.1) }
    }

    @Test func firstSessionAsksForWorkingWeight() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: nil)
        #expect(rec.status == .new)
        #expect(rec.targets.count == 3)
        #expect(rec.targets.allSatisfy { $0.weight == 0 && $0.reps == 5 })
    }

    @Test func allZeroWeightHistoryCountsAsNew() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((0, 8), (0, 8)))
        #expect(rec.status == .new)
    }

    @Test func hittingTopOfRangeAddsIncrementAndResetsReps() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((100, 8), (100, 8), (100, 8)))
        #expect(rec.status == .up)
        #expect(rec.targets.map(\.weight) == [105, 105, 105])
        #expect(rec.targets.map(\.reps) == [5, 5, 5])
    }

    @Test func insideRangeHoldsWeightAndAddsARep() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((100, 6), (100, 5), (100, 7)))
        #expect(rec.status == .hold)
        #expect(rec.targets.map(\.weight) == [100, 100, 100])
        #expect(rec.targets.map(\.reps) == [7, 6, 8])
    }

    @Test func eachSetProgressesIndependently() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((100, 8), (100, 6), (100, 6)))
        #expect(rec.status == .mixed)
        #expect(rec.targets[0] == SetTarget(setNumber: 1, weight: 105, reps: 5, status: .up))
        #expect(rec.targets[1] == SetTarget(setNumber: 2, weight: 100, reps: 7, status: .hold))
    }

    @Test func overshootJumpsToEstimatedMaxWeight() {
        // 143×10 → est. 1RM 190.7 → at 5 reps ≈ 163.4 → rounded down to 160.
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((143, 10), (143, 10), (143, 10)))
        #expect(rec.targets.map(\.weight) == [160, 160, 160])
        #expect(rec.targets.map(\.reps) == [5, 5, 5])
        #expect(rec.note.contains("estimated max"))
    }

    @Test func overshootNeverSuggestsLessThanOneIncrement() {
        let weight = ProgressiveOverloadEngine.rebaselinedWeight(lastWeight: 25, lastReps: 11, targetReps: 6, increment: 2.5)
        #expect(weight == 27.5)
    }

    @Test func fallingWellBelowRangeDropsOneIncrement() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((150, 3), (150, 3), (150, 3)))
        #expect(rec.status == .down)
        #expect(rec.targets.map(\.weight) == [145, 145, 145])
        #expect(rec.targets.map(\.reps) == [5, 5, 5])
    }

    @Test func oneRepUnderRangeHoldsAtBottomOfRange() {
        let rec = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((150, 4), (150, 4), (150, 4)))
        #expect(rec.status == .hold)
        #expect(rec.targets.map(\.weight) == [150, 150, 150])
        #expect(rec.targets.map(\.reps) == [5, 5, 5])
    }

    @Test func setCountFollowsProgramNotLastSession() {
        let fewer = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((100, 6), (100, 6)))
        #expect(fewer.targets.count == 3)
        #expect(fewer.targets[2] == SetTarget(setNumber: 3, weight: 100, reps: 7, status: .hold))

        let more = ProgressiveOverloadEngine.calculate(exercise: exercise, lastSets: sets((100, 6), (100, 6), (100, 6), (100, 6), (100, 6)))
        #expect(more.targets.count == 3)
    }

    @Test func epleyEstimate() {
        #expect(ProgressiveOverloadEngine.estimatedOneRepMax(weight: 100, reps: 1) == 100)
        #expect(abs(ProgressiveOverloadEngine.estimatedOneRepMax(weight: 145, reps: 9) - 188.5) < 0.001)
    }
}
