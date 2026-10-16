import SwiftUI
import SwiftData
import Charts

struct HistoryView: View {
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @Query(sort: \WellnessEntry.date) private var wellnessEntries: [WellnessEntry]

    @Environment(\.modelContext) private var modelContext
    @State private var sessionToDelete: WorkoutSession?
    @State private var selectedExerciseId: String = ExerciseCatalog.allExercises.first?.id ?? ""

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    bodyweightSection
                    exerciseProgressionSection
                    recentSessionsSection
                }
                .padding()
            }
            .scrollDismissesKeyboard(.interactively)
            .background(AppTheme.background)
            .navigationTitle("History")
            .confirmationDialog(
                "Delete this workout?",
                isPresented: Binding(get: { sessionToDelete != nil }, set: { if !$0 { sessionToDelete = nil } }),
                titleVisibility: .visible,
                presenting: sessionToDelete
            ) { session in
                Button("Delete \(DayType(rawValue: session.dayType)?.displayName ?? "") · \(session.date.formatted(.dateTime.month(.abbreviated).day()))", role: .destructive) {
                    modelContext.delete(session)
                    HapticManager.notification(.warning)
                }
                Button("Cancel", role: .cancel) {}
            } message: { _ in
                Text("This removes it from History and from future progression targets. It can't be undone.")
            }
            .tint(AppTheme.textPrimary)
            .navigationDestination(for: UUID.self) { id in
                if let session = sessions.first(where: { $0.id == id }) {
                    SessionDetailView(session: session)
                }
            }
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    @ViewBuilder
    private var bodyweightSection: some View {
        let data = wellnessEntries
            .filter { $0.bodyweight > 0 }
            .map { (date: $0.date, value: $0.bodyweight) }

        if data.count >= 2 {
            VStack(alignment: .leading, spacing: 12) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Bodyweight")
                            .font(.title3.bold())
                        if let latest = data.last {
                            let weightStr = latest.value.truncatingRemainder(dividingBy: 1) == 0
                                ? "\(Int(latest.value))"
                                : String(format: "%.1f", latest.value)
                            Text("\(weightStr) lbs")
                                .font(.system(.title, design: .rounded, weight: .bold).monospacedDigit())
                                .foregroundStyle(AppTheme.accent)
                        }
                    }
                    Spacer()
                    if data.count >= 2 {
                        let first = data.first!.value
                        let last = data.last!.value
                        let diff = last - first
                        let diffStr = diff >= 0
                            ? "+\(String(format: "%.1f", diff))"
                            : String(format: "%.1f", diff)
                        VStack(alignment: .trailing, spacing: 2) {
                            Text("Change")
                                .font(.caption)
                                .foregroundStyle(AppTheme.textSecondary)
                            Text("\(diffStr) lbs")
                                .font(.system(.subheadline, design: .rounded, weight: .semibold).monospacedDigit())
                                .foregroundStyle(diff <= 0 ? AppTheme.success : AppTheme.warning)
                        }
                    }
                }

                Chart {
                    ForEach(Array(data.enumerated()), id: \.offset) { _, point in
                        LineMark(
                            x: .value("Date", point.date),
                            y: .value("Weight", point.value)
                        )
                        .foregroundStyle(AppTheme.accent)
                        .interpolationMethod(.catmullRom)
                        .lineStyle(StrokeStyle(lineWidth: 2.5))

                        AreaMark(
                            x: .value("Date", point.date),
                            y: .value("Weight", point.value)
                        )
                        .foregroundStyle(
                            LinearGradient(
                                colors: [AppTheme.accent.opacity(0.3), AppTheme.accent.opacity(0.0)],
                                startPoint: .top,
                                endPoint: .bottom
                            )
                        )
                        .interpolationMethod(.catmullRom)

                        PointMark(
                            x: .value("Date", point.date),
                            y: .value("Weight", point.value)
                        )
                        .foregroundStyle(AppTheme.accent)
                        .symbolSize(25)
                    }
                }
                .chartYScale(domain: .automatic(includesZero: false))
                .chartYAxis {
                    AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { _ in
                        AxisGridLine(stroke: StrokeStyle(lineWidth: 0.3))
                            .foregroundStyle(AppTheme.textTertiary)
                        AxisValueLabel()
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }
                .chartXAxis {
                    AxisMarks(values: .automatic(desiredCount: 5)) { _ in
                        AxisGridLine(stroke: StrokeStyle(lineWidth: 0.3))
                            .foregroundStyle(AppTheme.textTertiary)
                        AxisValueLabel()
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }
                .frame(height: 220)

                let weights = data.map(\.value)
                Text("\(data.count) entries · \(String(format: "%.1f", weights.min() ?? 0))–\(String(format: "%.1f", weights.max() ?? 0)) lbs")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textTertiary)
            }
            .cardStyle()
        } else {
            ContentUnavailableView(
                "No bodyweight yet",
                systemImage: "scalemass",
                description: Text("Log bodyweight in the Stats tab to see your trend here.")
            )
            .cardStyle()
        }
    }

    private var exerciseProgressionSection: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Exercise Progression")
                .font(.title3.bold())

            Picker("Exercise", selection: $selectedExerciseId) {
                ForEach([DayType.push, .pull, .legs], id: \.self) { category in
                    Section(category.displayName) {
                        ForEach(ExerciseCatalog.exercises(for: category)) { exercise in
                            Text(exercise.name).tag(exercise.id)
                        }
                    }
                }
            }
            .pickerStyle(.menu)
            .tint(AppTheme.accent)

            progressionChart
        }
        .cardStyle()
    }

    @ViewBuilder
    private var progressionChart: some View {
        let chartData = progressionData(for: selectedExerciseId)
        let tint = ExerciseCatalog.exercise(byId: selectedExerciseId)?.category.tint ?? AppTheme.accent

        if chartData.count >= 2 {
            Chart {
                ForEach(Array(chartData.enumerated()), id: \.offset) { _, point in
                    LineMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.weight),
                        series: .value("Series", "Weight")
                    )
                    .foregroundStyle(tint)
                    .interpolationMethod(.catmullRom)

                    PointMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.weight)
                    )
                    .foregroundStyle(tint)
                    .symbolSize(30)
                }
            }
            .chartYScale(domain: .automatic(includesZero: false))
            .chartYAxis {
                AxisMarks(position: .leading) { _ in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: 0.3))
                        .foregroundStyle(AppTheme.textTertiary)
                    AxisValueLabel()
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
            .chartXAxis {
                AxisMarks(values: .automatic(desiredCount: 4)) { _ in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: 0.3))
                        .foregroundStyle(AppTheme.textTertiary)
                    AxisValueLabel()
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
            .frame(height: 200)

            HStack(spacing: 16) {
                HStack(spacing: 4) {
                    Circle().fill(tint).frame(width: 8, height: 8)
                    Text("Weight (lb)").font(.caption).foregroundStyle(AppTheme.textSecondary)
                }
            }
        } else {
            ContentUnavailableView(
                "Not enough data",
                systemImage: "chart.xyaxis.line",
                description: Text("Log this lift in 2 or more sessions to see a trend.")
            )
        }
    }

    private struct ProgressionPoint {
        let date: Date
        let weight: Double
        let bestReps: Int
    }

    private func progressionData(for exerciseId: String) -> [ProgressionPoint] {
        sessions.reversed().compactMap { session in
            guard let log = session.exercises.first(where: { $0.exerciseId == exerciseId }),
                  let maxWeightSet = log.sortedSets.max(by: { $0.weight < $1.weight })
            else { return nil }
            let bestReps = log.sortedSets.filter { $0.weight == maxWeightSet.weight }.map(\.reps).max() ?? 0
            return ProgressionPoint(date: session.date, weight: maxWeightSet.weight, bestReps: bestReps)
        }
    }

    private var recentSessionsSection: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Text("Sessions")
                .font(.title3.bold())

            if sessions.isEmpty {
                ContentUnavailableView(
                    "No workouts yet",
                    systemImage: "dumbbell",
                    description: Text("Finished workouts show up here.")
                )
            } else {
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(sessionsByMonth, id: \.month) { group in
                        Text(group.month, format: .dateTime.month(.wide).year())
                            .font(AppTheme.Typography.sectionHeader)
                            .textCase(.uppercase)
                            .foregroundStyle(AppTheme.textTertiary)
                            .padding(.top, AppTheme.Spacing.md)
                            .padding(.bottom, AppTheme.Spacing.xs)

                        ForEach(group.sessions) { session in
                            NavigationLink(value: session.id) {
                                SessionRowView(
                                    session: session,
                                    prCount: WorkoutStats.personalRecords(in: session, history: sessions).count
                                )
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                Button("Delete Workout", systemImage: "trash", role: .destructive) {
                                    sessionToDelete = session
                                }
                            }

                            if session.id != group.sessions.last?.id {
                                Divider().overlay(AppTheme.separator)
                            }
                        }
                    }
                }
            }
        }
        .cardStyle()
    }

    private var sessionsByMonth: [(month: Date, sessions: [WorkoutSession])] {
        let calendar = Calendar.current
        let grouped = Dictionary(grouping: sessions) { session in
            calendar.dateInterval(of: .month, for: session.date)?.start ?? session.date
        }
        return grouped
            .map { (month: $0.key, sessions: $0.value.sorted { $0.date > $1.date }) }
            .sorted { $0.month > $1.month }
    }
}
