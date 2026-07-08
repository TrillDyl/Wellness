import Foundation
import SwiftData

@Model
final class ExerciseLog {
    var id: UUID
    var exerciseId: String
    var order: Int

    var session: WorkoutSession?

    @Relationship(deleteRule: .cascade, inverse: \SetLog.exerciseLog)
    var sets: [SetLog]

    init(exerciseId: String, order: Int) {
        self.id = UUID()
        self.exerciseId = exerciseId
        self.order = order
        self.sets = []
    }

    var sortedSets: [SetLog] {
        sets.sorted { $0.setNumber < $1.setNumber }
    }
}
