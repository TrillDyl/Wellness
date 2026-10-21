import SwiftUI

/// Latest weight, change over the logged period, and the trend.
struct BodyweightCard: View {
    let entries: [WellnessEntry]

    private var logged: [WellnessEntry] {
        entries.filter { $0.bodyweight > 0 }.sorted { $0.date < $1.date }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Text("Bodyweight")
                .font(.title3.bold())

            if let first = logged.first, let latest = logged.last, logged.count >= 2 {
                let change = latest.bodyweight - first.bodyweight
                HStack(alignment: .firstTextBaseline) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text("\(WorkoutStats.formatWeight(latest.bodyweight)) lb")
                            .font(AppTheme.Typography.heroNumber)
                        Text(latest.date, format: .dateTime.month(.abbreviated).day())
                            .font(.caption)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    Spacer()
                    VStack(alignment: .trailing, spacing: 0) {
                        Text("Since \(first.date.formatted(.dateTime.month(.abbreviated).day()))")
                            .font(.caption)
                            .foregroundStyle(AppTheme.textSecondary)
                        Text("\(change >= 0 ? "+" : "")\(WorkoutStats.formatWeight(change)) lb")
                            .font(AppTheme.Typography.metricSmall)
                            .foregroundStyle(AppTheme.textPrimary)
                    }
                }
                .accessibilityElement(children: .combine)

                BodyweightTrendChart(entries: logged)

                Text("\(logged.count) weigh-ins · Tap a point to open that day")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textTertiary)
            } else {
                ContentUnavailableView(
                    "Not enough weigh-ins",
                    systemImage: "scalemass",
                    description: Text("Log your weight on two or more mornings to see a trend.")
                )
            }
        }
        .cardStyle()
    }
}
