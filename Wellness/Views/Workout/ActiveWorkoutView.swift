import SwiftUI
import SwiftData

struct ActiveWorkoutView: View {
    let dayType: DayType
    let onDismiss: () -> Void

    @Environment(\.modelContext) private var modelContext
    @Query(sort: \WorkoutSession.date, order: .reverse) private var allSessions: [WorkoutSession]

    @State private var setWeights: [[Double]] = []
    @State private var setReps: [[Int]] = []
    @State private var showSuccess = false

    private var exercises: [ExerciseDefinition] {
        ExerciseCatalog.exercises(for: dayType)
    }

    private var lastSession: WorkoutSession? {
        allSessions.first { $0.dayType == dayType.rawValue }
    }

    private var recommendations: [OverloadRecommendation] {
        exercises.map { exercise in
            let lastLog = lastSession?.exercises.first { $0.exerciseId == exercise.id }
            return ProgressiveOverloadEngine.calculate(exercise: exercise, lastExerciseLog: lastLog)
        }
    }

    var body: some View {
        NavigationStack {
            ZStack {
                ScrollView {
                    VStack(spacing: 12) {
                        if let last = lastSession {
                            Text("Last session: \(last.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())")
                                .font(.caption)
                                .foregroundStyle(AppTheme.textTertiary)
                        }

                        ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                            if index < setWeights.count {
                                ExerciseCardView(
                                    exercise: exercise,
                                    recommendation: recommendations[index],
                                    setWeights: $setWeights[index],
                                    setReps: $setReps[index]
                                )
                            }
                        }

                        Button {
                            finishWorkout()
                        } label: {
                            Text("Finish Workout")
                                .font(.headline)
                                .foregroundStyle(.white)
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 16)
                                .background(AppTheme.accent)
                                .clipShape(RoundedRectangle(cornerRadius: AppTheme.buttonRadius))
                        }
                        .padding(.top, 8)
                        .padding(.bottom, 40)
                    }
                    .padding()
                }
                .scrollDismissesKeyboard(.interactively)
                .background(Color.black)

                if showSuccess {
                    successOverlay
                }
            }
            .navigationTitle(dayType.displayName)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") {
                        onDismiss()
                    }
                    .foregroundStyle(AppTheme.textSecondary)
                }
                ToolbarItem(placement: .principal) {
                    Label(dayType.displayName, systemImage: dayType.symbol)
                        .labelStyle(.titleAndIcon)
                        .font(.headline)
                }
            }
        }
        .onAppear { initializeSets() }
    }

    private func initializeSets() {
        let recs = recommendations
        setWeights = recs.map { rec in rec.targets.map(\.weight) }
        setReps = recs.map { rec in rec.targets.map(\.reps) }
    }

    private func finishWorkout() {
        let session = WorkoutSession(date: Date(), dayType: dayType.rawValue)
        session.completedAt = Date()

        for (index, exercise) in exercises.enumerated() {
            guard index < setWeights.count else { continue }
            let log = ExerciseLog(exerciseId: exercise.id, order: index)

            for setIndex in setWeights[index].indices {
                let setLog = SetLog(
                    setNumber: setIndex + 1,
                    weight: setWeights[index][setIndex],
                    reps: setReps[index][setIndex]
                )
                log.sets.append(setLog)
            }

            session.exercises.append(log)
        }

        modelContext.insert(session)

        let today = Calendar.current.startOfDay(for: Date())
        let workoutTaskId = "workout"
        let descriptor = FetchDescriptor<DailyTaskCompletion>(
            predicate: #Predicate { $0.taskId == workoutTaskId && $0.date == today }
        )
        if let existing = try? modelContext.fetch(descriptor), existing.isEmpty {
            modelContext.insert(DailyTaskCompletion(date: today, taskId: workoutTaskId))
        }

        HapticManager.notification(.success)
        withAnimation { showSuccess = true }

        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
            onDismiss()
        }
    }

    private var successOverlay: some View {
        ZStack {
            Color.black.opacity(0.85)
                .ignoresSafeArea()

            VStack(spacing: 20) {
                Image(systemName: "checkmark.circle.fill")
                    .font(.system(size: 80))
                    .accessibilityHidden(true)
                    .foregroundStyle(AppTheme.success)
                    .symbolEffect(.bounce, value: showSuccess)

                Text("Workout Complete!")
                    .font(.title.bold())
                    .foregroundStyle(.white)

                Label(dayType.displayName, systemImage: dayType.symbol)
                    .font(.title3)
                    .foregroundStyle(AppTheme.textSecondary)
            }
        }
    }
}
