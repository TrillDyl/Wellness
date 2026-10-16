import SwiftUI

struct ProgramView: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    scheduleCard
                    programCard(dayType: .push)
                    programCard(dayType: .pull)
                    programCard(dayType: .legs)
                    recoveryCard
                    wellnessReferenceCard
                    DataManagementView()
                        .padding(.horizontal)
                }
                .padding(.vertical)
            }
            .background(Color.black)
            .navigationTitle("Program")
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    private var scheduleCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Weekly Schedule")
                .font(.headline)

            // Monday-first, driven by the same schedule the app uses.
            ForEach([2, 3, 4, 5, 6, 7, 1], id: \.self) { weekday in
                let dayType = DayType.scheduled(for: weekday)
                HStack {
                    Text(Calendar.current.weekdaySymbols[weekday - 1])
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(maxWidth: 110, alignment: .leading)
                    Label(dayType.displayName, systemImage: dayType.symbol)
                        .font(.system(.subheadline, weight: .medium))
                        .foregroundStyle(dayType.tint)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle()
        .padding(.horizontal)
    }

    private func programCard(dayType: DayType) -> some View {
        let exercises = ExerciseCatalog.exercises(for: dayType)
        return VStack(alignment: .leading, spacing: 12) {
            Label(dayType.displayName, systemImage: dayType.symbol)
                .font(.headline)
                .foregroundStyle(dayType.tint)

            ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                HStack(alignment: .top, spacing: 10) {
                    Text("\(index + 1).")
                        .font(.system(.footnote, design: .rounded, weight: .semibold).monospacedDigit())
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 24, alignment: .trailing)

                    VStack(alignment: .leading, spacing: 2) {
                        Text(exercise.name)
                            .font(.system(.subheadline, weight: .medium))
                        HStack(spacing: 8) {
                            Text(exercise.notes)
                                .font(.caption)
                                .foregroundStyle(AppTheme.textTertiary)
                            Spacer()
                            let incStr = exercise.weightIncrement.truncatingRemainder(dividingBy: 1) == 0
                                ? "\(Int(exercise.weightIncrement))"
                                : String(format: "%.1f", exercise.weightIncrement)
                            Text("+\(incStr)lb")
                                .font(.system(.caption, design: .rounded, weight: .medium).monospacedDigit())
                                .foregroundStyle(AppTheme.success)
                            Text(exercise.repRangeText)
                                .font(.system(.caption, design: .rounded, weight: .medium).monospacedDigit())
                                .foregroundStyle(AppTheme.textSecondary)
                        }
                    }
                }
                if index < exercises.count - 1 {
                    Divider().background(AppTheme.textTertiary.opacity(0.3))
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }

    private var recoveryCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Recovery", systemImage: DayType.recovery.symbol)
                .font(.headline)

            ForEach(Array(RecoveryItem.items.enumerated()), id: \.element.id) { index, item in
                HStack(alignment: .top, spacing: 10) {
                    Text("\(index + 1).")
                        .font(.system(.footnote, design: .rounded, weight: .semibold).monospacedDigit())
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 24, alignment: .trailing)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.name)
                            .font(.system(.subheadline, weight: .medium))
                        Text(item.detail)
                            .font(.caption)
                            .foregroundStyle(AppTheme.textTertiary)
                    }
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }

    private var wellnessReferenceCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Daily Wellness", systemImage: "checklist")
                .font(.headline)

            let items = [
                "Walk 15-20 min daily (post-meal ideal)",
                "Zone 2 cardio 120-150 min/week total",
                "7-9 hours sleep",
                "Water: ~half bodyweight (lbs) in oz",
                "Protein: 0.7-1.0g per lb bodyweight",
                "Creatine 3-5g, Vitamin D, Omega-3, Magnesium",
            ]

            ForEach(items, id: \.self) { item in
                HStack(alignment: .top, spacing: 8) {
                    Circle()
                        .fill(AppTheme.accent)
                        .frame(width: 6, height: 6)
                        .padding(.top, 6)
                    Text(item)
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }
}
