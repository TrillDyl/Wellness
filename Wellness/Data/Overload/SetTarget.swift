import Foundation

struct SetTarget: Equatable, Sendable {
    let setNumber: Int
    let weight: Double
    let reps: Int
    let status: SetStatus
}
