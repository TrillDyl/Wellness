import Foundation
import SwiftData

@Model
final class SetLog {
    var id: UUID
    var setNumber: Int
    var weight: Double
    var reps: Int

    var exerciseLog: ExerciseLog?

    init(setNumber: Int, weight: Double, reps: Int) {
        self.id = UUID()
        self.setNumber = setNumber
        self.weight = weight
        self.reps = reps
    }
}
