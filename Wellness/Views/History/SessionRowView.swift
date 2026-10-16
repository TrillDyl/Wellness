import SwiftUI

struct SessionRowView: View {
    let session: WorkoutSession
    let prCount: Int

    private var dayType: DayType {
        DayType(rawValue: session.dayType) ?? .push
    }

    var body: some View {
        HStack(spacing: AppTheme.Spacing.md) {
            DayBadge(dayType: dayType, size: 44)

            VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                HStack(spacing: AppTheme.Spacing.sm) {
                    Text(dayType.displayName)
                        .font(.headline)
                        .foregroundStyle(AppTheme.textPrimary)
                    if prCount > 0 {
                        Label("\(prCount) PR\(prCount == 1 ? "" : "s")", systemImage: "trophy.fill")
                            .font(AppTheme.Typography.chip)
                            .foregroundStyle(AppTheme.warning)
                            .padding(.horizontal, AppTheme.Spacing.sm)
                            .padding(.vertical, AppTheme.Spacing.xxs)
                            .background(AppTheme.warning.opacity(0.15), in: .capsule)
                            .lineLimit(1)
                            .fixedSize()
                    }
                }
                Text(session.date, format: .dateTime.weekday(.wide).month(.abbreviated).day())
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
            }

            Spacer(minLength: 0)

            VStack(alignment: .trailing, spacing: AppTheme.Spacing.xxs) {
                Text("\(WorkoutStats.formatVolume(WorkoutStats.volume(of: session))) lb")
                    .font(AppTheme.Typography.number)
                    .foregroundStyle(AppTheme.textPrimary)
                Text("\(WorkoutStats.setCount(of: session)) \(WorkoutStats.setCount(of: session) == 1 ? "set" : "sets")")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textTertiary)
            }

            Image(systemName: "chevron.right")
                .font(.system(.footnote, weight: .semibold))
                .foregroundStyle(AppTheme.textTertiary)
                .accessibilityHidden(true)
        }
        .padding(.vertical, AppTheme.Spacing.sm)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
}
