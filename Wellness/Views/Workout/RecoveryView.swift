import SwiftUI
import SwiftData

struct RecoveryView: View {
    let onDismiss: () -> Void

    @Query private var completions: [DailyTaskCompletion]
    @Environment(\.modelContext) private var modelContext

    private var today: Date {
        Calendar.current.startOfDay(for: Date())
    }

    private var todayCompletions: Set<String> {
        Set(completions.filter { Calendar.current.isDate($0.date, inSameDayAs: today) }.map(\.taskId))
    }

    private var completedCount: Int {
        RecoveryItem.items.filter { todayCompletions.contains($0.id) }.count
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 8) {
                    ForEach(RecoveryItem.items) { item in
                        ChecklistItemRow(
                            label: "\(item.name) — \(item.detail)",
                            icon: "figure.flexibility",
                            isChecked: todayCompletions.contains(item.id)
                        ) {
                            toggleItem(item.id)
                        }
                        .padding(.horizontal)
                    }

                    HStack {
                        Spacer()
                        Text("\(completedCount)/\(RecoveryItem.items.count) complete")
                            .font(.system(.subheadline, weight: .semibold))
                            .foregroundStyle(completedCount == RecoveryItem.items.count ? AppTheme.success : AppTheme.textSecondary)
                        Spacer()
                    }
                    .padding(.top, 16)
                    .padding(.bottom, 40)
                }
                .padding(.vertical)
            }
            .background(AppTheme.background)
            .navigationTitle("Recovery")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Done") { onDismiss() }
                        .foregroundStyle(AppTheme.accent)
                }
            }
        }
    }

    private func toggleItem(_ itemId: String) {
        if let existing = completions.first(where: {
            $0.taskId == itemId && Calendar.current.isDate($0.date, inSameDayAs: today)
        }) {
            modelContext.delete(existing)
        } else {
            modelContext.insert(DailyTaskCompletion(date: today, taskId: itemId))
        }
    }
}
