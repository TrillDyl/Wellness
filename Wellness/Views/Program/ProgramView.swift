import SwiftUI

struct ProgramView: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    scheduleCard
                    programCard(title: "💪 Push", exercises: ExerciseCatalog.push)
                    programCard(title: "🔗 Pull", exercises: ExerciseCatalog.pull)
                    programCard(title: "🦵 Legs", exercises: ExerciseCatalog.legs)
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

            let schedule: [(String, String)] = [
                ("Monday", "Push 💪"),
                ("Tuesday", "Pull 🔗"),
                ("Wednesday", "Legs 🦵"),
                ("Thursday", "Push 💪"),
                ("Friday", "Pull 🔗"),
                ("Saturday", "Recovery 🧘"),
                ("Sunday", "Rest 😴"),
            ]

            ForEach(schedule, id: \.0) { day, workout in
                HStack {
                    Text(day)
                        .font(.system(size: 14))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 90, alignment: .leading)
                    Text(workout)
                        .font(.system(size: 14, weight: .medium))
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }

    private func programCard(title: String, exercises: [ExerciseDefinition]) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(title)
                .font(.headline)

            ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                HStack(alignment: .top, spacing: 10) {
                    Text("\(index + 1).")
                        .font(.system(size: 13, weight: .semibold, design: .monospaced))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 24, alignment: .trailing)

                    VStack(alignment: .leading, spacing: 2) {
                        Text(exercise.name)
                            .font(.system(size: 14, weight: .medium))
                        HStack(spacing: 8) {
                            Text(exercise.notes)
                                .font(.system(size: 12))
                                .foregroundStyle(AppTheme.textTertiary)
                            Spacer()
                            let incStr = exercise.weightIncrement.truncatingRemainder(dividingBy: 1) == 0
                                ? "\(Int(exercise.weightIncrement))"
                                : String(format: "%.1f", exercise.weightIncrement)
                            Text("+\(incStr)lb")
                                .font(.system(size: 11, weight: .medium, design: .monospaced))
                                .foregroundStyle(AppTheme.success)
                            Text(exercise.repRangeText)
                                .font(.system(size: 11, weight: .medium, design: .monospaced))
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
            Text("🧘 Recovery")
                .font(.headline)

            ForEach(Array(RecoveryItem.items.enumerated()), id: \.element.id) { index, item in
                HStack(alignment: .top, spacing: 10) {
                    Text("\(index + 1).")
                        .font(.system(size: 13, weight: .semibold, design: .monospaced))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 24, alignment: .trailing)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.name)
                            .font(.system(size: 14, weight: .medium))
                        Text(item.detail)
                            .font(.system(size: 12))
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
            Text("📋 Daily Wellness")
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
                        .font(.system(size: 13))
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }
}
