import Foundation

/// A set as the engine sees it: plain values, so targets can be computed (and tested)
/// without SwiftData.
struct LoggedSet: Equatable, Sendable {
    var weight: Double
    var reps: Int
}

extension LoggedSet {
    init(_ set: SetLog) {
        self.init(weight: set.weight, reps: set.reps)
    }
}
