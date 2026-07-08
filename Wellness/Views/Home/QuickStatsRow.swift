import SwiftUI
import SwiftData

struct QuickStatsRow: View {
    @Query private var sessions: [WorkoutSession]
    @Query(sort: \WellnessEntry.date, order: .reverse) private var wellnessEntries: [WellnessEntry]

    var body: some View {
        HStack(spacing: AppTheme.cardSpacing) {
            statCard(title: "Total Workouts", value: "\(sessions.count)", icon: "flame.fill")
            statCard(title: "This Week", value: "\(thisWeekCount)", icon: "calendar")
            statCard(title: "Bodyweight", value: bodyweightText, icon: "scalemass.fill")
        }
    }

    private func statCard(title: String, value: String, icon: String) -> some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(AppTheme.accent)
            Text(value)
                .font(.system(size: 20, weight: .bold, design: .monospaced))
                .foregroundStyle(.white)
            Text(title)
                .font(.system(size: 11))
                .foregroundStyle(AppTheme.textSecondary)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(AppTheme.cardBackground)
        .clipShape(RoundedRectangle(cornerRadius: AppTheme.cornerRadius))
    }

    private var thisWeekCount: Int {
        let calendar = Calendar.current
        let now = Date()
        var cal = calendar
        cal.firstWeekday = 2
        guard let weekStart = cal.dateInterval(of: .weekOfYear, for: now)?.start else { return 0 }
        return sessions.filter { $0.date >= weekStart }.count
    }

    private var bodyweightText: String {
        guard let latest = wellnessEntries.first, latest.bodyweight > 0 else { return "--" }
        if latest.bodyweight.truncatingRemainder(dividingBy: 1) == 0 {
            return "\(Int(latest.bodyweight))"
        }
        return String(format: "%.1f", latest.bodyweight)
    }
}
