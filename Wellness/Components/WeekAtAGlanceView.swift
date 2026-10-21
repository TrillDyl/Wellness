import SwiftUI
import SwiftData

struct WeekAtAGlanceView: View {
    @Query private var sessions: [WorkoutSession]
    @Query private var taskCompletions: [DailyTaskCompletion]
    @Query private var notes: [DiaryEntry]

    @State private var selectedDay: SelectedDay?

    private let calendar = Calendar.current
    private let dayLabels = ["M", "T", "W", "T", "F", "S", "S"]
    private let weekdayOrder = [2, 3, 4, 5, 6, 7, 1]

    var body: some View {
        let weekDates = currentWeekDates()
        HStack(spacing: AppTheme.Spacing.xs) {
            ForEach(Array(zip(weekDates.indices, weekDates)), id: \.0) { index, date in
                let isFuture = date > calendar.startOfDay(for: .now)
                Button {
                    selectedDay = SelectedDay(date)
                } label: {
                    dayColumn(
                        label: dayLabels[index],
                        dayType: DayType.scheduled(for: weekdayOrder[index]),
                        isToday: calendar.isDateInToday(date),
                        isDone: hasWorkout(on: date),
                        isPast: date < calendar.startOfDay(for: .now),
                        hasNote: noteDays.contains(calendar.startOfDay(for: date))
                    )
                }
                .buttonStyle(.plain)
                .disabled(isFuture)
            }
        }
        .daySheet($selectedDay)
    }

    private var noteDays: Set<Date> {
        Set(notes.map(\.date))
    }

    private func dayColumn(label: String, dayType: DayType, isToday: Bool, isDone: Bool, isPast: Bool, hasNote: Bool) -> some View {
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

            Circle()
                .fill(hasNote ? AppTheme.textSecondary : .clear)
                .frame(width: 5, height: 5)
        }
        .frame(maxWidth: .infinity)
        .contentShape(.rect)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(label), \(dayType.displayName)\(isDone ? ", done" : "")\(hasNote ? ", has note" : "")\(isToday ? ", today" : "")")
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
