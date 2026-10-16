import SwiftUI
import SwiftData

struct SessionDetailView: View {
    let session: WorkoutSession

    @Query(sort: \WorkoutSession.date) private var history: [WorkoutSession]
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss

    @State private var isEditing = false
    @State private var showDeleteConfirm = false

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

                if isEditing {
                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        Label("Delete Workout", systemImage: "trash")
                            .font(.headline)
                            .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                    }
                    .buttonStyle(.glass)
                    .tint(AppTheme.accent)
                    .padding(.top, AppTheme.Spacing.md)
                }
            }
            .padding()
            .animation(AppTheme.Motion.standard, value: isEditing)
        }
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button(isEditing ? "Done" : "Edit") {
                    isEditing.toggle()
                }
                .bold(isEditing)
            }
        }
        .confirmationDialog("Delete this workout?", isPresented: $showDeleteConfirm, titleVisibility: .visible) {
            Button("Delete Workout", role: .destructive) {
                modelContext.delete(session)
                dismiss()
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("This removes it from History and from future progression targets. It can't be undone.")
        }
        .tint(AppTheme.textPrimary)
        .background(AppTheme.background)
        .navigationTitle(session.date.formatted(.dateTime.month(.abbreviated).day()))
        .navigationBarTitleDisplayMode(.inline)
        .keyboardDoneToolbar()
        .sensoryFeedback(.impact(weight: .light), trigger: isEditing)
        .sensoryFeedback(.impact(weight: .light), trigger: WorkoutStats.setCount(of: session))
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
                if isEditing {
                    EditableSetRow(
                        set: set,
                        weightStep: ExerciseCatalog.exercise(byId: log.exerciseId)?.weightIncrement ?? 5
                    ) {
                        deleteSet(set, from: log)
                    }
                } else {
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
            }

            if isEditing {
                Button("Add Set", systemImage: "plus") {
                    let last = log.sortedSets.last
                    log.sets.append(SetLog(setNumber: log.sets.count + 1, weight: last?.weight ?? 0, reps: last?.reps ?? 5))
                }
                .font(.system(.footnote, weight: .semibold))
                .buttonStyle(.bordered)
                .tint(AppTheme.accent)
            }

            if bestMax > 0 && !isEditing {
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

    private func deleteSet(_ set: SetLog, from log: ExerciseLog) {
        // Removing the workout's only remaining set would delete the whole session, so ask first.
        if WorkoutStats.setCount(of: session) == 1 {
            showDeleteConfirm = true
            return
        }
        log.sets.removeAll { $0.id == set.id }
        modelContext.delete(set)
        // Keep set numbers contiguous so the overload engine lines sets up correctly.
        for (index, remaining) in log.sortedSets.enumerated() {
            remaining.setNumber = index + 1
        }
        if log.sets.isEmpty {
            session.exercises.removeAll { $0.id == log.id }
            modelContext.delete(log)
        }
    }
}

#Preview {
    NavigationStack {
        SessionDetailView(session: PreviewData.latestSession)
    }
    .modelContainer(PreviewData.container)
    .preferredColorScheme(.dark)
}
