import SwiftUI
import SwiftData

struct StatsView: View {
    @Query(sort: \WellnessEntry.date, order: .reverse) private var entries: [WellnessEntry]
    @Environment(\.modelContext) private var modelContext

    @State private var sleep: Double = 7.5
    @State private var bodyweight: Double = 0
    @State private var water: Double = 64
    @State private var energy: Int = 3
    @State private var mood: Int = 3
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
                    checkInForm
                    bodyweightChart
                    sleepChart
                }
                .padding()
            }
            .background(Color.black)
            .navigationTitle("Stats")
            .navigationBarTitleDisplayMode(.inline)
            .onAppear { loadTodayValues() }
        }
    }

    private var checkInForm: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                Text("Daily Check-In")
                    .font(.headline)
                Spacer()
                if todayEntry != nil {
                    Text("Editing today's entry")
                        .font(.caption)
                        .foregroundStyle(AppTheme.warning)
                }
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("Sleep (hours)")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
                StepperDoubleInput(label: "hr", value: $sleep, step: 0.5, minimum: 0, maximum: 24, decimals: 1)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("Bodyweight (lbs)")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
                StepperDoubleInput(label: "lb", value: $bodyweight, step: 0.5, minimum: 0, maximum: 999, decimals: 1)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("Water (oz)")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
                StepperDoubleInput(label: "oz", value: $water, step: 8, minimum: 0, maximum: 500, decimals: 0)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("Energy")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
                ratingSelector(value: $energy)
            }

            VStack(alignment: .leading, spacing: 4) {
                Text("Mood")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
                ratingSelector(value: $mood)
            }

            ZStack {
                Button {
                    saveCheckIn()
                } label: {
                    Text(showSavedBanner ? "Saved!" : "Save Check-In")
                        .font(.headline)
                        .foregroundStyle(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(showSavedBanner ? AppTheme.success : AppTheme.accent)
                        .clipShape(RoundedRectangle(cornerRadius: AppTheme.buttonRadius))
                }
                .disabled(showSavedBanner)
            }
        }
        .cardStyle()
    }

    private func ratingSelector(value: Binding<Int>) -> some View {
        HStack(spacing: 8) {
            ForEach(1...5, id: \.self) { level in
                Button {
                    value.wrappedValue = level
                    HapticManager.selection()
                } label: {
                    Text("\(level)")
                        .font(.system(size: 16, weight: .semibold))
                        .frame(width: 44, height: 40)
                        .background(value.wrappedValue == level ? AppTheme.accent : AppTheme.cardBackgroundLighter)
                        .foregroundStyle(.white)
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func loadTodayValues() {
        if let entry = todayEntry {
            sleep = entry.sleep
            bodyweight = entry.bodyweight
            water = entry.water
            energy = entry.energy
            mood = entry.mood
        } else if let lastEntry = entries.first {
            bodyweight = lastEntry.bodyweight
        }
    }

    private func saveCheckIn() {
        if let existing = todayEntry {
            existing.sleep = sleep
            existing.bodyweight = bodyweight
            existing.water = water
            existing.energy = energy
            existing.mood = mood
        } else {
            let entry = WellnessEntry(
                date: today,
                sleep: sleep,
                bodyweight: bodyweight,
                water: water,
                energy: energy,
                mood: mood
            )
            modelContext.insert(entry)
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
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            withAnimation { showSavedBanner = false }
        }
    }

    @ViewBuilder
    private var bodyweightChart: some View {
        let data = entries
            .filter { $0.bodyweight > 0 }
            .suffix(30)
            .map { (date: $0.date, value: $0.bodyweight) }

        if data.count >= 3 {
            VStack(alignment: .leading, spacing: 8) {
                Text("Bodyweight History")
                    .font(.headline)
                let weights = data.map(\.value)
                Text("\(data.count) entries · \(String(format: "%.0f", weights.min() ?? 0))-\(String(format: "%.0f", weights.max() ?? 0)) lbs")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textSecondary)
                MiniLineChart(data: data, lineColor: AppTheme.accent, height: 180)
            }
            .cardStyle()
        }
    }

    @ViewBuilder
    private var sleepChart: some View {
        let data = entries
            .filter { $0.sleep > 0 }
            .suffix(14)
            .map { (date: $0.date, value: $0.sleep) }

        if data.count >= 3 {
            VStack(alignment: .leading, spacing: 8) {
                Text("Sleep Trend")
                    .font(.headline)
                MiniLineChart(data: data, lineColor: AppTheme.sleepPurple, height: 160)
            }
            .cardStyle()
        }
    }
}
