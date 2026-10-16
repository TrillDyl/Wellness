import SwiftUI
import SwiftData

struct WeekAtAGlanceView: View {
    @Query private var sessions: [WorkoutSession]
    @Query private var taskCompletions: [DailyTaskCompletion]

    private let calendar = Calendar.current
    private let dayLabels = ["M", "T", "W", "T", "F", "S", "S"]
    private let weekdayOrder = [2, 3, 4, 5, 6, 7, 1]

    var body: some View {
        let weekDates = currentWeekDates()
        HStack(spacing: AppTheme.Spacing.xs) {
            ForEach(Array(zip(weekDates.indices, weekDates)), id: \.0) { index, date in
                dayColumn(
                    label: dayLabels[index],
                    dayType: DayType.scheduled(for: weekdayOrder[index]),
                    isToday: calendar.isDateInToday(date),
                    isDone: hasWorkout(on: date),
                    isPast: date < calendar.startOfDay(for: .now)
                )
            }
        }
    }

    private func dayColumn(label: String, dayType: DayType, isToday: Bool, isDone: Bool, isPast: Bool) -> some View {
        VStack(spacing: AppTheme.Spacing.sm) {
            Text(label)
                .font(.system(.caption, weight: isToday ? .heavy : .semibold))
                .foregroundStyle(isToday ? AppTheme.textPrimary : AppTheme.textSecondary)

            ZStack {
                RoundedRectangle(cornerRadius: 12)
                    .fill(isDone ? dayType.tint : dayType.tint.opacity(isPast ? 0.06 : 0.14))
                Image(systemName: isDone ? "checkmark" : dayType.symbol)
                    .font(.system(.footnote, weight: .bold))
                    .foregroundStyle(isDone ? .white : dayType.tint.opacity(isPast ? 0.4 : 1))
            }
            .frame(height: 40)
            .overlay {
                if isToday {
                    RoundedRectangle(cornerRadius: 12)
                        .strokeBorder(dayType.tint, lineWidth: 2)
                }
            }
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(label), \(dayType.displayName)\(isDone ? ", done" : "")\(isToday ? ", today" : "")")
    }

    private func currentWeekDates() -> [Date] {
        let today = Date()
        var cal = Calendar.current
        cal.firstWeekday = 2
        guard let weekStart = cal.dateInterval(of: .weekOfYear, for: today)?.start else {
            return []
        }
        return (0..<7).compactMap { cal.date(byAdding: .day, value: $0, to: weekStart) }
    }

    private func hasWorkout(on date: Date) -> Bool {
        let start = calendar.startOfDay(for: date)
        guard let end = calendar.date(byAdding: .day, value: 1, to: start) else { return false }
        return sessions.contains { $0.date >= start && $0.date < end }
    }
}
