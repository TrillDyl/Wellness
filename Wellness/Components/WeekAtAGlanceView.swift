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
        HStack(spacing: 0) {
            ForEach(Array(zip(weekDates.indices, weekDates)), id: \.0) { index, date in
                let dayType = DayType.scheduled(for: weekdayOrder[index])
                let isToday = calendar.isDateInToday(date)
                let hasWorkout = hasWorkout(on: date)

                VStack(spacing: 6) {
                    Text(dayLabels[index])
                        .font(.system(.caption, weight: .semibold))
                        .foregroundStyle(isToday ? .white : AppTheme.textSecondary)

                    ZStack {
                        if hasWorkout {
                            Circle()
                                .fill(AppTheme.success)
                                .frame(width: 28, height: 28)
                            Image(systemName: "checkmark")
                                .font(.system(.caption, weight: .bold))
                                .foregroundStyle(.white)
                        } else if isToday {
                            Circle()
                                .stroke(AppTheme.accent, lineWidth: 2)
                                .frame(width: 28, height: 28)
                            Circle()
                                .fill(AppTheme.accent)
                                .frame(width: 8, height: 8)
                        } else if date < Date() {
                            Circle()
                                .stroke(AppTheme.textTertiary, lineWidth: 1.5)
                                .frame(width: 28, height: 28)
                        } else {
                            Circle()
                                .stroke(AppTheme.textTertiary.opacity(0.4), lineWidth: 1)
                                .frame(width: 28, height: 28)
                        }
                    }

                    Text(dayType.scheduleLabel)
                        .font(.system(.caption2, weight: .medium))
                        .foregroundStyle(AppTheme.textTertiary)
                }
                .frame(maxWidth: .infinity)
            }
        }
        .padding(.vertical, 12)
        .padding(.horizontal, 8)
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
