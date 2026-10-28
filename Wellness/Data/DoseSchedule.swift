import Foundation

/// Weekly Dupixent countdown. The next dose is always counted from the day the last one was
/// marked, so a late dose pushes the whole schedule back rather than leaving you "behind".
enum DoseSchedule {
    static let name = "Dupixent"
    static let intervalDays = 7

    enum Status: Equatable {
        /// No dose logged yet, so there's nothing to count from.
        case notStarted
        case dueIn(days: Int)
        case dueToday
        case overdue(days: Int)
    }

    static func nextDue(after lastDose: Date, calendar: Calendar = .current) -> Date {
        let day = calendar.startOfDay(for: lastDose)
        return calendar.date(byAdding: .day, value: intervalDays, to: day) ?? day
    }

    static func status(lastDose: Date?, today: Date = .now, calendar: Calendar = .current) -> Status {
        guard let lastDose else { return .notStarted }
        let due = nextDue(after: lastDose, calendar: calendar)
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: today), to: due).day ?? 0
        if days > 0 { return .dueIn(days: days) }
        if days == 0 { return .dueToday }
        return .overdue(days: -days)
    }
}
