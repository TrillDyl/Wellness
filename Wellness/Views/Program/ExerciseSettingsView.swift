import SwiftUI

/// Edit one exercise's sets, rep range, weight step, and rest. Saved immediately.
struct ExerciseSettingsView: View {
    let exerciseId: String

    @AppStorage(ProgramOverrides.storageKey) private var overridesData: Data?

    private var base: ExerciseDefinition? {
        ExerciseCatalog.defaultExercise(byId: exerciseId)
    }

    private var settings: ExerciseSettings {
        ProgramOverrides.decode(overridesData)[exerciseId] ?? ExerciseSettings()
    }

    private var current: ExerciseDefinition? {
        base.map { ProgramOverrides.apply(settings, to: $0) }
    }

    var body: some View {
        if let base, let current {
            Form {
                Section {
                    LabeledContent("Exercise", value: current.name)
                    Text(current.notes)
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }

                Section {
                    Stepper(value: binding(\.sets, default: base.defaultSets), in: 1...6) {
                        LabeledContent("Sets", value: "\(current.defaultSets)")
                    }
                    Stepper(value: binding(\.repMin, default: base.repRangeMin), in: 1...20) {
                        LabeledContent("Rep range low", value: "\(current.repRangeMin)")
                    }
                    Stepper(value: binding(\.repMax, default: base.repRangeMax), in: current.repRangeMin...25) {
                        LabeledContent("Rep range high", value: "\(current.repRangeMax)")
                    }
                } header: {
                    Text("Volume")
                } footer: {
                    Text("Hit the high end on a set and that set goes up in weight next time. Default: \(base.repRangeText).")
                }

                Section {
                    Stepper(value: binding(\.increment, default: base.weightIncrement), in: 0.5...25, step: 0.5) {
                        LabeledContent("Weight step", value: "\(WorkoutStats.formatWeight(current.weightIncrement)) lb")
                    }
                } header: {
                    Text("Progression")
                } footer: {
                    Text("Match the smallest jump your machine or plates allow. Default: \(WorkoutStats.formatWeight(base.weightIncrement)) lb.")
                }

                Section {
                    Stepper(value: binding(\.restSeconds, default: base.defaultRestSeconds), in: 30...300, step: 15) {
                        LabeledContent("Rest", value: Duration.seconds(current.restSeconds).formatted(.time(pattern: .minuteSecond)))
                    }
                } footer: {
                    Text("Starts automatically when you check off a set. Default: \(Duration.seconds(base.defaultRestSeconds).formatted(.time(pattern: .minuteSecond))).")
                }

                if !settings.isEmpty {
                    Section {
                        Button("Reset to Default", role: .destructive) {
                            update { $0 = ExerciseSettings() }
                        }
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .sensoryFeedback(trigger: settings.isEmpty) { _, reset in reset ? .impact(weight: .light) : nil }
            .background(AppTheme.background)
            .navigationTitle(current.name)
            .navigationBarTitleDisplayMode(.inline)
        } else {
            ContentUnavailableView("Exercise not found", systemImage: "questionmark.circle")
        }
    }

    /// A binding that shows the default when unset and clears the override when set back to it.
    private func binding<Value: Equatable>(_ keyPath: WritableKeyPath<ExerciseSettings, Value?>, default defaultValue: Value) -> Binding<Value> {
        Binding(
            get: { settings[keyPath: keyPath] ?? defaultValue },
            set: { newValue in update { $0[keyPath: keyPath] = newValue == defaultValue ? nil : newValue } }
        )
    }

    private func update(_ change: (inout ExerciseSettings) -> Void) {
        var all = ProgramOverrides.decode(overridesData)
        var entry = all[exerciseId] ?? ExerciseSettings()
        change(&entry)
        all[exerciseId] = entry
        ProgramOverrides.save(all)
    }
}

#Preview {
    NavigationStack {
        ExerciseSettingsView(exerciseId: "flat-bench")
    }
    .preferredColorScheme(.dark)
}
