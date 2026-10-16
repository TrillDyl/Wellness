import Foundation

struct ExerciseDefinition: Identifiable, Equatable, Sendable {
    let id: String
    let name: String
    let category: DayType
    var defaultSets: Int
    var repRangeMin: Int
    var repRangeMax: Int
    var weightIncrement: Double
    let notes: String
    /// Set from the in-app program editor; nil means use the default for the rep range.
    var restOverride: Int? = nil

    var repRangeText: String {
        "\(defaultSets)×\(repRangeMin)-\(repRangeMax)"
    }

    /// Heavy compounds (bottom of range ≤ 5 reps) default to 3 min, everything else 2 min.
    var defaultRestSeconds: Int {
        repRangeMin <= 5 ? 180 : 120
    }

    var restSeconds: Int {
        restOverride ?? defaultRestSeconds
    }
}
