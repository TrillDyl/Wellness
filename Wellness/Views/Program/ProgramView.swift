import SwiftData
import SwiftUI

/// Schedule, exercise settings, reminders and backups. Opened from the gear on Home.
struct ProgramView: View {
    /// Read so the cards refresh as soon as an exercise is edited.
    @AppStorage(ProgramOverrides.storageKey) private var overridesData: Data?

    private struct ExerciseRoute: Hashable {
        let id: String
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                scheduleCard
                programCard(dayType: .push)
                programCard(dayType: .pull)
                programCard(dayType: .legs)
                ReminderSettingsCard()
                    .padding(.horizontal)
                recoveryCard
                wellnessReferenceCard
                DataManagementView()
                    .padding(.horizontal)
            }
            .padding(.vertical)
        }
        .background(AppTheme.background)
        .navigationTitle("Program")
        .navigationDestination(for: ExerciseRoute.self) { route in
            ExerciseSettingsView(exerciseId: route.id)
        }
        .navigationBarTitleDisplayMode(.inline)
    }

    private var scheduleCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Weekly Schedule")
                .font(.title3.bold())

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
        let overrides = ProgramOverrides.decode(overridesData)
        let exercises = ExerciseCatalog.exercises(for: dayType)
        let totalSets = exercises.reduce(0) { $0 + $1.defaultSets }
        return VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            HStack(spacing: AppTheme.Spacing.md) {
                DayBadge(dayType: dayType, size: 44)
                VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                    Text(dayType.displayName)
                        .font(.title3.bold())
                    Text("\(exercises.count) exercises · \(totalSets) sets · \(dayType.description)")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }

            ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                NavigationLink(value: ExerciseRoute(id: exercise.id)) {
                HStack(alignment: .center, spacing: AppTheme.Spacing.md) {
                    Text("\(index + 1)")
                        .font(.system(.footnote, design: .rounded, weight: .bold).monospacedDigit())
                        .foregroundStyle(dayType.tint)
                        .frame(width: 28, height: 28)
                        .background(dayType.tint.opacity(0.14), in: .circle)

                    VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                        HStack(spacing: AppTheme.Spacing.xs) {
                            Text(exercise.name)
                                .font(.system(.subheadline, weight: .semibold))
                            if overrides[exercise.id] != nil {
                                Image(systemName: "pencil.circle.fill")
                                    .font(.caption)
                                    .foregroundStyle(dayType.tint)
                                    .accessibilityLabel("Edited")
                            }
                        }
                        Text(exercise.notes)
                            .font(.caption)
                            .foregroundStyle(AppTheme.textTertiary)
                    }

                    Spacer(minLength: 0)

                    VStack(alignment: .trailing, spacing: AppTheme.Spacing.xxs) {
                        Text(exercise.repRangeText)
                            .font(AppTheme.Typography.number)
                        Text("+\(WorkoutStats.formatWeight(exercise.weightIncrement)) lb · \(Duration.seconds(exercise.restSeconds).formatted(.time(pattern: .minuteSecond)))")
                            .font(.caption)
                            .foregroundStyle(AppTheme.textTertiary)
                    }

                    Image(systemName: "chevron.right")
                        .font(.system(.caption, weight: .semibold))
                        .foregroundStyle(AppTheme.textTertiary)
                        .accessibilityHidden(true)
                }
                .contentShape(.rect)
                .accessibilityElement(children: .combine)
                .accessibilityHint("Edit sets, reps, weight step, and rest")
                }
                .buttonStyle(.plain)

                if index < exercises.count - 1 {
                    Divider().overlay(AppTheme.separator)
                }
            }
        }
        .cardStyle()
        .padding(.horizontal)
    }

    private var recoveryCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Daily Finisher", systemImage: DayType.recovery.symbol)
                .font(.title3.bold())
                .foregroundStyle(DayType.recovery.tint)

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
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle()
        .padding(.horizontal)
    }

    private var wellnessReferenceCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("Daily Wellness", systemImage: "checklist")
                .font(.title3.bold())

            let items = [
                "Walk 15-20 min daily (post-meal ideal)",
                "Zone 2 cardio 120-150 min/week total",
                "Protein: 0.7-1.0g per lb bodyweight",
                "Creatine 3-5g, Vitamin D, Omega-3, Magnesium",
            ]

            ForEach(items, id: \.self) { item in
                HStack(alignment: .top, spacing: 8) {
                    Circle()
                        .fill(AppTheme.textTertiary)
                        .frame(width: 5, height: 5)
                        .padding(.top, 6)
                    Text(item)
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle()
        .padding(.horizontal)
    }
}

#Preview {
    NavigationStack {
        ProgramView()
    }
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
