import Foundation

enum DayType: String, CaseIterable, Identifiable, Codable, Sendable {
    case push, pull, legs, recovery, rest

    var id: String { rawValue }

    var displayName: String {
        rawValue.capitalized
    }

    var description: String {
        switch self {
        case .push: "Chest, Shoulders, Triceps"
        case .pull: "Back, Traps, Biceps"
        case .legs: "Quads, Hams, Glutes, Calves"
        case .recovery: "Mobility, Cardio, Stretching"
        case .rest: "Full rest - recover and grow"
        }
    }

    static func scheduled(for weekday: Int) -> DayType {
        switch weekday {
        case 2: .push
        case 3: .pull
        case 4: .legs
        case 5: .push
        case 6: .pull
        case 7: .recovery
        case 1: .rest
        default: .rest
        }
    }

    static func scheduledToday() -> DayType {
        let weekday = Calendar.current.component(.weekday, from: Date())
        return scheduled(for: weekday)
    }
}
