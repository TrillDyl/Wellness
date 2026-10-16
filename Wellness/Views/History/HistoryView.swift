import SwiftUI
import SwiftData
import Charts

struct HistoryView: View {
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @Query(sort: \WellnessEntry.date) private var wellnessEntries: [WellnessEntry]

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
            .background(Color.black)
            .navigationTitle("History")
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
            VStack(spacing: 8) {
                Image(systemName: "scalemass.fill")
                    .font(.title)
                    .foregroundStyle(AppTheme.textTertiary)
                Text("Log bodyweight in the Stats tab to see your trend here")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textTertiary)
                    .multilineTextAlignment(.center)
            }
            .frame(maxWidth: .infinity)
            .padding(.vertical, 24)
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

        if chartData.count >= 2 {
            Chart {
                ForEach(Array(chartData.enumerated()), id: \.offset) { _, point in
                    LineMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.weight),
                        series: .value("Series", "Weight")
                    )
                    .foregroundStyle(AppTheme.accent)
                    .interpolationMethod(.catmullRom)

                    PointMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.weight)
                    )
                    .foregroundStyle(AppTheme.accent)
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
                    Circle().fill(AppTheme.accent).frame(width: 8, height: 8)
                    Text("Weight (lb)").font(.caption).foregroundStyle(AppTheme.textSecondary)
                }
            }
        } else {
            Text("Need 2+ sessions for a trend")
                .font(.subheadline)
                .foregroundStyle(AppTheme.textTertiary)
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.vertical, 20)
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
        VStack(alignment: .leading, spacing: 12) {
            Text("Recent Sessions")
                .font(.title3.bold())

            if sessions.isEmpty {
                Text("No workouts logged yet")
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textTertiary)
                    .frame(maxWidth: .infinity, alignment: .center)
                    .padding(.vertical, 20)
            } else {
                ForEach(sessions) { session in
                    SessionRowView(session: session)
                }
            }
        }
        .cardStyle()
    }
}

struct SessionRowView: View {
    let session: WorkoutSession
    @State private var isExpanded = false

    private var dayType: DayType {
        DayType(rawValue: session.dayType) ?? .push
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button {
                withAnimation(.easeInOut(duration: 0.2)) {
                    isExpanded.toggle()
                }
            } label: {
                HStack(spacing: 12) {
                    DayBadge(dayType: dayType, size: 36)

                    VStack(alignment: .leading, spacing: 2) {
                        Text(dayType.displayName.uppercased())
                            .font(.system(.subheadline, weight: .bold))
                            .foregroundStyle(.white)
                        Text(session.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())
                            .font(.caption)
                            .foregroundStyle(AppTheme.textSecondary)
                    }

                    Spacer()

                    let totalSets = session.exercises.reduce(0) { $0 + $1.sets.count }
                    Text("\(session.exercises.count) exercises · \(totalSets) sets")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textTertiary)

                    Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textTertiary)
                }
                .padding(.vertical, 8)
                .contentShape(Rectangle())
            }
            .buttonStyle(.plain)

            if isExpanded {
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(session.exercises.sorted { $0.order < $1.order }) { log in
                        let name = ExerciseCatalog.exercise(byId: log.exerciseId)?.name ?? log.exerciseId
                        let setsStr = log.sortedSets.map { set in
                            let w = set.weight.truncatingRemainder(dividingBy: 1) == 0
                                ? "\(Int(set.weight))"
                                : String(format: "%.1f", set.weight)
                            return "\(w)×\(set.reps)"
                        }.joined(separator: "  ")

                        VStack(alignment: .leading, spacing: 2) {
                            Text(name)
                                .font(.system(.footnote, weight: .medium))
                                .foregroundStyle(.white)
                            Text(setsStr)
                                .font(.system(.caption, design: .rounded).monospacedDigit())
                                .foregroundStyle(AppTheme.textSecondary)
                        }
                        .padding(.vertical, 2)
                    }
                }
                .padding(.leading, 44)
                .padding(.bottom, 8)
                .transition(.opacity)
            }
        }
    }
}
