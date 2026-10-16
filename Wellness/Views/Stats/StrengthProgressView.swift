import SwiftUI
import SwiftData
import Charts

/// Estimated 1RM over time for one lift, with PR sessions marked.
struct StrengthProgressView: View {
    @Query(sort: \WorkoutSession.date) private var sessions: [WorkoutSession]

    @State private var selectedExerciseId: String?
    @State private var scrubDate: Date?

    private struct Point: Identifiable {
        let date: Date
        let estimatedMax: Double
        let bestWeight: Double
        let bestReps: Int
        let isPR: Bool
        var id: Date { date }
    }

    /// Programmed exercises that have at least one weighted set logged.
    private var loggedExercises: [ExerciseDefinition] {
        let logged = Set(sessions.flatMap { $0.exercises.filter { $0.sets.contains { $0.weight > 0 } }.map(\.exerciseId) })
        return ExerciseCatalog.allExercises.filter { logged.contains($0.id) }
    }

    private var exerciseId: String? {
        selectedExerciseId ?? loggedExercises.first?.id
    }

    private var points: [Point] {
        guard let exerciseId else { return [] }
        var runningBest = 0.0
        return sessions.compactMap { session in
            guard let log = session.exercises.first(where: { $0.exerciseId == exerciseId }) else { return nil }
            let best = log.sets
                .filter { $0.weight > 0 && $0.reps > 0 }
                .max { oneRM($0) < oneRM($1) }
            guard let best else { return nil }
            let estimate = oneRM(best)
            let isPR = estimate > runningBest
            runningBest = max(runningBest, estimate)
            return Point(date: session.date, estimatedMax: estimate, bestWeight: best.weight, bestReps: best.reps, isPR: isPR)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Label("Strength", systemImage: "trophy.fill")
                .font(.title3.bold())
                .foregroundStyle(AppTheme.warning)

            if !loggedExercises.isEmpty {
                Picker("Exercise", selection: Binding(
                    get: { exerciseId ?? "" },
                    set: { selectedExerciseId = $0 }
                )) {
                    ForEach(loggedExercises) { exercise in
                        Text(exercise.name).tag(exercise.id)
                    }
                }
                .pickerStyle(.menu)
                .tint(AppTheme.textPrimary)
                .padding(.horizontal, AppTheme.Spacing.xs)
                .background(AppTheme.cardBackgroundLighter, in: .capsule)
            }

            let points = points
            if points.isEmpty {
                ContentUnavailableView(
                    "No lifts logged yet",
                    systemImage: "chart.line.uptrend.xyaxis",
                    description: Text("Finish a workout with weights entered to see your estimated 1-rep max here.")
                )
                .frame(minHeight: 200)
            } else {
                summary(points)
                chart(points)
            }
        }
        .cardStyle()
        .onChange(of: exerciseId) { scrubDate = nil }
    }

    private func summary(_ points: [Point]) -> some View {
        let best = points.max { $0.estimatedMax < $1.estimatedMax }!
        let change = (points.last?.estimatedMax ?? 0) - (points.first?.estimatedMax ?? 0)
        let shown = scrubbedPoint(in: points) ?? best

        return HStack(alignment: .bottom) {
            VStack(alignment: .leading, spacing: 0) {
                Text(scrubDate == nil ? "Best est. 1RM" : shown.date.formatted(.dateTime.month(.abbreviated).day()))
                    .font(.caption)
                    .foregroundStyle(AppTheme.textSecondary)
                Text("\(format(shown.estimatedMax)) lb")
                    .font(AppTheme.Typography.heroNumber)
                    .contentTransition(.numericText())
                Text("\(format(shown.bestWeight)) × \(shown.bestReps)")
                    .font(AppTheme.Typography.number)
                    .foregroundStyle(AppTheme.textSecondary)
            }
            Spacer()
            if points.count > 1 {
                VStack(alignment: .trailing, spacing: 0) {
                    Text("Since first")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textSecondary)
                    Label("\(change >= 0 ? "+" : "")\(format(change)) lb",
                          systemImage: change >= 0 ? "arrow.up.right" : "arrow.down.right")
                        .font(AppTheme.Typography.metricSmall)
                        .foregroundStyle(change >= 0 ? AppTheme.success : AppTheme.warning)
                }
            }
        }
        .accessibilityElement(children: .combine)
    }

    private func chart(_ points: [Point]) -> some View {
        Chart {
            ForEach(points) { point in
                LineMark(x: .value("Date", point.date), y: .value("Est. 1RM", point.estimatedMax))
                    .foregroundStyle(AppTheme.warning)
                    .interpolationMethod(.monotone)
                    .lineStyle(StrokeStyle(lineWidth: 2.5, lineCap: .round))

                PointMark(x: .value("Date", point.date), y: .value("Est. 1RM", point.estimatedMax))
                    .foregroundStyle(point.isPR ? AppTheme.warning : AppTheme.textTertiary)
                    .symbol(point.isPR ? .diamond : .circle)
                    .symbolSize(point.isPR ? 70 : 30)
            }

            if let scrubbed = scrubbedPoint(in: points) {
                RuleMark(x: .value("Date", scrubbed.date))
                    .foregroundStyle(AppTheme.textTertiary)
                    .lineStyle(StrokeStyle(lineWidth: 1, dash: [3, 3]))
            }
        }
        .chartYScale(domain: .automatic(includesZero: false))
        .chartXSelection(value: $scrubDate)
        .frame(height: 200)
        .accessibilityLabel("Estimated one rep max over time")
    }

    private func scrubbedPoint(in points: [Point]) -> Point? {
        guard let scrubDate else { return nil }
        return points.min { abs($0.date.timeIntervalSince(scrubDate)) < abs($1.date.timeIntervalSince(scrubDate)) }
    }

    private func oneRM(_ set: SetLog) -> Double {
        ProgressiveOverloadEngine.estimatedOneRepMax(weight: set.weight, reps: set.reps)
    }

    private func format(_ value: Double) -> String {
        value.formatted(.number.precision(.fractionLength(0...1)))
    }
}
