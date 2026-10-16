import SwiftUI
import SwiftData

struct SessionDetailView: View {
    let session: WorkoutSession

    @Query(sort: \WorkoutSession.date) private var history: [WorkoutSession]

    private var dayType: DayType {
        DayType(rawValue: session.dayType) ?? .push
    }

    var body: some View {
        let records = WorkoutStats.personalRecords(in: session, history: history)

        ScrollView {
            VStack(alignment: .leading, spacing: AppTheme.cardSpacing) {
                header
                statsRow(prCount: records.count)

                ForEach(session.exercises.sorted { $0.order < $1.order }) { log in
                    exerciseCard(log, isPR: records.contains(log.exerciseId))
                }
            }
            .padding()
        }
        .background(AppTheme.background)
        .navigationTitle(session.date.formatted(.dateTime.month(.abbreviated).day()))
        .navigationBarTitleDisplayMode(.inline)
    }

    private var header: some View {
        HStack(spacing: AppTheme.Spacing.md) {
            DayBadge(dayType: dayType, size: 56)
            VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                Text(dayType.displayName)
                    .font(.system(.largeTitle, design: .rounded, weight: .heavy))
                Text(session.date, format: .dateTime.weekday(.wide).month(.wide).day().year())
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
            }
        }
        .padding(.bottom, AppTheme.Spacing.sm)
    }

    private func statsRow(prCount: Int) -> some View {
        HStack(spacing: AppTheme.cardSpacing) {
            statTile("Volume", value: "\(WorkoutStats.formatVolume(WorkoutStats.volume(of: session)))", unit: "lb")
            statTile("Sets", value: "\(WorkoutStats.setCount(of: session))", unit: nil)
            statTile("PRs", value: "\(prCount)", unit: nil, tint: prCount > 0 ? AppTheme.warning : nil)
        }
    }

    private func statTile(_ title: String, value: String, unit: String?, tint: Color? = nil) -> some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
            Text(title)
                .font(.caption)
                .foregroundStyle(AppTheme.textSecondary)
            HStack(alignment: .firstTextBaseline, spacing: AppTheme.Spacing.xxs) {
                Text(value)
                    .font(AppTheme.Typography.metric)
                    .foregroundStyle(tint ?? AppTheme.textPrimary)
                if let unit {
                    Text(unit)
                        .font(.caption)
                        .foregroundStyle(AppTheme.textTertiary)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle()
        .accessibilityElement(children: .combine)
    }

    private func exerciseCard(_ log: ExerciseLog, isPR: Bool) -> some View {
        let name = ExerciseCatalog.exercise(byId: log.exerciseId)?.name ?? log.exerciseId
        let bestMax = WorkoutStats.bestEstimatedMax(in: log)

        return VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
            HStack {
                Text(name)
                    .font(.headline)
                Spacer()
                if isPR {
                    Label("PR", systemImage: "trophy.fill")
                        .font(AppTheme.Typography.chip)
                        .foregroundStyle(AppTheme.warning)
                }
            }

            ForEach(log.sortedSets) { set in
                HStack {
                    Text("\(set.setNumber)")
                        .font(AppTheme.Typography.number)
                        .foregroundStyle(AppTheme.textTertiary)
                        .frame(width: 24, alignment: .leading)
                    Text("\(WorkoutStats.formatWeight(set.weight)) lb × \(set.reps)")
                        .font(AppTheme.Typography.number)
                    Spacer()
                }
            }

            if bestMax > 0 {
                Text("Best est. 1RM \(WorkoutStats.formatWeight(bestMax)) lb")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textSecondary)
            }
        }
        .cardStyle()
        .overlay {
            if isPR {
                RoundedRectangle(cornerRadius: AppTheme.cornerRadius)
                    .strokeBorder(AppTheme.warning.opacity(0.4), lineWidth: 1)
            }
        }
    }
}
