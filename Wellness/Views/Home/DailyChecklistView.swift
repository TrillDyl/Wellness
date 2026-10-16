import SwiftUI
import SwiftData

struct DailyChecklistView: View {
    let dayType: DayType

    @Query private var completions: [DailyTaskCompletion]
    @Environment(\.modelContext) private var modelContext

    private var today: Date {
        Calendar.current.startOfDay(for: Date())
    }

    private var tasks: [DailyTask] {
        DailyTaskList.tasks(for: dayType)
    }

    private var todayCompletions: Set<String> {
        Set(completions.filter { Calendar.current.isDate($0.date, inSameDayAs: today) }.map(\.taskId))
    }

    private var completedCount: Int {
        tasks.filter { todayCompletions.contains($0.id) }.count
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("Daily Checklist")
                    .font(.headline)
                Spacer()
                Text("\(completedCount)/\(tasks.count)")
                    .font(.system(.subheadline, design: .rounded, weight: .semibold).monospacedDigit())
                    .foregroundStyle(completedCount == tasks.count ? AppTheme.success : AppTheme.textSecondary)
            }
            .padding(.bottom, 4)

            ForEach(tasks) { task in
                ChecklistItemRow(
                    label: task.label,
                    icon: task.icon,
                    isChecked: todayCompletions.contains(task.id)
                ) {
                    toggleTask(task.id)
                }
            }

            if completedCount == tasks.count {
                HStack {
                    Image(systemName: "star.fill")
                        .foregroundStyle(AppTheme.warning)
                    Text("All done today! Great work.")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(AppTheme.success)
                }
                .padding(.top, 4)
            }
        }
        .cardStyle()
    }

    private func toggleTask(_ taskId: String) {
        if let existing = completions.first(where: {
            $0.taskId == taskId && Calendar.current.isDate($0.date, inSameDayAs: today)
        }) {
            modelContext.delete(existing)
        } else {
            modelContext.insert(DailyTaskCompletion(date: today, taskId: taskId))
        }
    }
}
