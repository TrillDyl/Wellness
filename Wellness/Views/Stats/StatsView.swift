import SwiftUI
import SwiftData

struct StatsView: View {
    @Query(sort: \WellnessEntry.date, order: .reverse) private var entries: [WellnessEntry]
    @Environment(\.modelContext) private var modelContext

    @State private var bodyweight: Double = 159
    @State private var showSavedBanner = false

    private var today: Date {
        Calendar.current.startOfDay(for: Date())
    }

    private var todayEntry: WellnessEntry? {
        entries.first { Calendar.current.isDate($0.date, inSameDayAs: today) }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    StrengthProgressView()
                    weighInCard
                    bodyweightChart
                }
                .padding()
            }
            .scrollDismissesKeyboard(.interactively)
            .background(AppTheme.background)
            .navigationTitle("Stats")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear { loadTodayValues() }
        }
    }

    private var weighInCard: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.lg) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                    Label("Morning Weigh-In", systemImage: "scalemass.fill")
                        .font(.title3.bold())
                    Text("Fasted, after the bathroom, before food or water.")
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
                Spacer()
                if todayEntry != nil {
                    Label("Logged", systemImage: "checkmark.circle.fill")
                        .font(AppTheme.Typography.chip)
                        .foregroundStyle(AppTheme.success)
                }
            }

            HStack {
                Spacer()
                StepperDoubleInput(label: "lb", value: $bodyweight, step: 0.2, minimum: 0, maximum: 999, decimals: 1, fieldWidth: 96)
                Spacer()
            }

            Button(action: saveWeighIn) {
                Label(showSavedBanner ? "Saved" : (todayEntry == nil ? "Log Weight" : "Update Weight"),
                      systemImage: showSavedBanner ? "checkmark" : "square.and.arrow.down")
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                    .contentTransition(.symbolEffect(.replace))
            }
            .buttonStyle(.glassProminent)
            .tint(showSavedBanner ? AppTheme.success : AppTheme.accent)
            .disabled(showSavedBanner)
        }
        .cardStyle()
    }

    private func loadTodayValues() {
        if let entry = todayEntry, entry.bodyweight > 0 {
            bodyweight = entry.bodyweight
        } else if let lastEntry = entries.first(where: { $0.bodyweight > 0 }) {
            bodyweight = lastEntry.bodyweight
        }
    }

    private func saveWeighIn() {
        if let existing = todayEntry {
            existing.bodyweight = bodyweight
        } else {
            modelContext.insert(WellnessEntry(date: today, bodyweight: bodyweight))
        }

        let checkinId = "checkin"
        let descriptor = FetchDescriptor<DailyTaskCompletion>(
            predicate: #Predicate { $0.taskId == checkinId && $0.date == today }
        )
        if let existing = try? modelContext.fetch(descriptor), existing.isEmpty {
            modelContext.insert(DailyTaskCompletion(date: today, taskId: checkinId))
        }

        HapticManager.notification(.success)
        withAnimation { showSavedBanner = true }
        Task {
            try? await Task.sleep(for: .seconds(1.5))
            withAnimation { showSavedBanner = false }
        }
    }

    @ViewBuilder
    private var bodyweightChart: some View {
        let data = entries
            .filter { $0.bodyweight > 0 }
            .map { (date: $0.date, value: $0.bodyweight) }

        if data.count >= 3 {
            VStack(alignment: .leading, spacing: 8) {
                Text("Bodyweight History")
                    .font(.title3.bold())
                let weights = data.map(\.value)
                Text("\(data.count) entries · \(String(format: "%.1f", weights.min() ?? 0))–\(String(format: "%.1f", weights.max() ?? 0)) lbs")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textSecondary)
                MiniLineChart(data: data, lineColor: AppTheme.accent, height: 180)
            }
            .cardStyle()
        }
    }
}
