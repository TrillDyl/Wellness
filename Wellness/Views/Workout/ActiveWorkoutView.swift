import SwiftUI
import SwiftData

struct ActiveWorkoutView: View {
    let dayType: DayType
    /// Called once the session is saved, before the view dismisses itself.
    var onFinish: () -> Void = {}
    let onDismiss: () -> Void

    @Environment(\.modelContext) private var modelContext
    @Query(sort: \WorkoutSession.date, order: .reverse) private var allSessions: [WorkoutSession]

    @State private var setWeights: [[Double]] = []
    @State private var setReps: [[Int]] = []
    @State private var setDone: [[Bool]] = []
    @State private var expanded: [Bool] = []
    @State private var restEndDate: Date?
    @State private var restTotal = 120
    @State private var startedAt = Date.now
    @State private var showSuccess = false
    @State private var isLoaded = false
    @State private var isSaving = false
    @State private var showDiscardDialog = false
    @State private var showFinishDialog = false
    @State private var showNothingToSave = false
    /// What the sets looked like before you touched anything, to tell whether there's work to lose.
    @State private var freshExercises: [WorkoutDraft.ExerciseState] = []

    @AppStorage(WorkoutDraft.storageKey) private var draftData: Data?

    private var exercises: [ExerciseDefinition] {
        ExerciseCatalog.exercises(for: dayType)
    }

    private var lastSession: WorkoutSession? {
        ExerciseHistory.newestFirst(allSessions).first { $0.dayType == dayType.rawValue }
    }

    private var recommendations: [OverloadRecommendation] {
        let history = ExerciseHistory.newestFirst(allSessions)
        return exercises.map { exercise in
            ProgressiveOverloadEngine.calculate(
                exercise: exercise,
                lastSets: ExerciseHistory.lastSets(for: exercise.id, in: history)
            )
        }
    }

    private var totalSets: Int { setDone.joined().count }
    private var doneSets: Int { setDone.joined().filter(\.self).count }

    private var currentExercises: [WorkoutDraft.ExerciseState] {
        exercises.indices.compactMap { index in
            guard index < setWeights.count else { return nil }
            return WorkoutDraft.ExerciseState(
                exerciseId: exercises[index].id,
                weights: setWeights[index],
                reps: setReps[index],
                done: setDone[index]
            )
        }
    }

    private var currentDraft: WorkoutDraft {
        WorkoutDraft(dayType: dayType, startedAt: startedAt, exercises: currentExercises,
                     restEndDate: restEndDate, restTotal: restTotal)
    }

    private var hasUnsavedWork: Bool {
        doneSets > 0 || currentExercises != freshExercises
    }

    var body: some View {
        NavigationStack {
            ZStack {
                ScrollView {
                    VStack(spacing: AppTheme.cardSpacing) {
                        progressHeader

                        let recs = recommendations
                        ForEach(Array(exercises.enumerated()), id: \.element.id) { index, exercise in
                            if index < setWeights.count {
                                ExerciseCardView(
                                    exercise: exercise,
                                    recommendation: recs[index],
                                    setWeights: $setWeights[index],
                                    setReps: $setReps[index],
                                    setDone: $setDone[index],
                                    isExpanded: $expanded[index]
                                ) {
                                    setCompleted(exerciseIndex: index)
                                }
                            }
                        }
                    }
                    .padding()
                }
                .scrollDismissesKeyboard(.interactively)
                .background(AppTheme.background)
                .safeAreaInset(edge: .bottom) {
                    bottomBar
                }

                if showSuccess {
                    successOverlay
                }
            }
            .navigationBarTitleDisplayMode(.inline)
            .keyboardDoneToolbar()
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") {
                        if hasUnsavedWork {
                            showDiscardDialog = true
                        } else {
                            draftData = nil
                            onDismiss()
                        }
                    }
                    .confirmationDialog("Leave this workout?", isPresented: $showDiscardDialog, titleVisibility: .visible) {
                        Button("Save for Later") { onDismiss() }
                        Button("Discard Workout", role: .destructive) {
                            draftData = nil
                            onDismiss()
                        }
                        Button("Keep Going", role: .cancel) {}
                    } message: {
                        Text("Your sets are saved as a draft. You can pick up where you left off from Home or the Workout tab.")
                    }
                    // Keep dialog choices neutral; only destructive ones should read red.
                    .tint(AppTheme.textPrimary)
                }
                ToolbarItem(placement: .principal) {
                    Label(dayType.displayName, systemImage: dayType.symbol)
                        .labelStyle(.titleAndIcon)
                        .font(.headline)
                        .foregroundStyle(dayType.tint)
                }
            }
        }
        .onAppear { initializeSets() }
        .sensoryFeedback(trigger: showSuccess) { _, shown in shown ? .success : nil }
        .onChange(of: currentDraft) { _, draft in
            guard isLoaded, !isSaving else { return }
            draftData = draft.encoded()
        }
        .task { await RestNotifier.requestAuthorization() }
        .onChange(of: restEndDate) { _, newValue in
            if let newValue {
                RestNotifier.schedule(at: newValue, nextUp: nextUpName())
            } else {
                RestNotifier.cancel()
            }
        }
        .onDisappear { RestNotifier.cancel() }
    }

    /// The exercise you'll be doing after this rest: the first one with sets left.
    private func nextUpName() -> String? {
        guard let index = setDone.indices.first(where: { !setDone[$0].allSatisfy(\.self) }),
              index < exercises.count else { return nil }
        return exercises[index].name
    }

    private var progressHeader: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 0) {
                    Text("\(doneSets)/\(totalSets)")
                        .font(AppTheme.Typography.heroNumber)
                        .contentTransition(.numericText())
                    Text("sets done")
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
                Spacer()
                VStack(alignment: .trailing, spacing: 0) {
                    Text(startedAt, style: .timer)
                        .font(AppTheme.Typography.metric)
                        .monospacedDigit()
                    Text("elapsed")
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
            ProgressView(value: Double(doneSets), total: Double(max(totalSets, 1)))
                .tint(dayType.tint)
            if let last = lastSession {
                Text("Last \(dayType.displayName.lowercased()) session \(last.date, format: .relative(presentation: .named))")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textTertiary)
            }
        }
        .animation(AppTheme.Motion.standard, value: doneSets)
        .padding(.bottom, AppTheme.Spacing.sm)
    }

    private var bottomBar: some View {
        VStack(spacing: AppTheme.Spacing.sm) {
            RestTimerBar(endDate: $restEndDate, totalSeconds: restTotal, tint: dayType.tint)
                .transition(.move(edge: .bottom).combined(with: .opacity))

            Button {
                if doneSets == totalSets {
                    finishWorkout(checkedOnly: true)
                } else {
                    showFinishDialog = true
                }
            } label: {
                Label("Finish Workout", systemImage: "flag.checkered")
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
            }
            .buttonStyle(.glassProminent)
            .tint(doneSets == totalSets && totalSets > 0 ? AppTheme.success : dayType.tint)
            .disabled(isSaving)
            .hiddenWhileTypingNumbers()
            .confirmationDialog(
                "\(totalSets - doneSets) set\(totalSets - doneSets == 1 ? "" : "s") not checked off",
                isPresented: $showFinishDialog,
                titleVisibility: .visible
            ) {
                if doneSets > 0 {
                    Button("Save Checked Sets Only") { finishWorkout(checkedOnly: true) }
                }
                Button("Save All Entered Sets") { finishWorkout(checkedOnly: false) }
                Button("Keep Going", role: .cancel) {}
            } message: {
                Text("Unchecked sets with no weight are never saved.")
            }
            .alert("Nothing to save", isPresented: $showNothingToSave) {
                Button("OK", role: .cancel) {}
            } message: {
                Text("Check off a set or enter a weight first.")
            }
            .tint(AppTheme.textPrimary)
        }
        .padding(.horizontal)
        .padding(.bottom, AppTheme.Spacing.sm)
        .animation(AppTheme.Motion.standard, value: restEndDate)
    }

    private func initializeSets() {
        guard !isLoaded else { return }
        let recs = recommendations
        freshExercises = exercises.indices.map { index in
            WorkoutDraft.ExerciseState(
                exerciseId: exercises[index].id,
                weights: recs[index].targets.map(\.weight),
                reps: recs[index].targets.map(\.reps),
                done: recs[index].targets.map { _ in false }
            )
        }

        let draft = WorkoutDraft.decode(draftData).flatMap { $0.dayType == dayType && !$0.isStale ? $0 : nil }
        // Match saved sets by exercise ID so a program change can't shift them onto the wrong lift.
        let states = freshExercises.map { fresh in
            draft?.exercises.first { $0.exerciseId == fresh.exerciseId } ?? fresh
        }
        setWeights = states.map(\.weights)
        setReps = states.map(\.reps)
        setDone = states.map(\.done)

        let firstOpen = setDone.firstIndex { !$0.allSatisfy(\.self) } ?? 0
        expanded = states.indices.map { $0 == firstOpen }
        startedAt = draft?.startedAt ?? .now
        restTotal = draft?.restTotal ?? restTotal
        if let end = draft?.restEndDate, end > .now {
            restEndDate = end
        }
        isLoaded = true
    }

    private func setCompleted(exerciseIndex index: Int) {
        let exercise = exercises[index]
        restTotal = exercise.restSeconds
        restEndDate = Date.now.addingTimeInterval(TimeInterval(exercise.restSeconds))

        // Exercise finished — fold it up and open the next one still to do.
        if setDone[index].allSatisfy(\.self) {
            withAnimation(AppTheme.Motion.standard) {
                expanded[index] = false
                if let next = setDone.indices.first(where: { $0 > index && !setDone[$0].allSatisfy(\.self) }) {
                    expanded[next] = true
                }
            }
        }
    }

    private func finishWorkout(checkedOnly: Bool) {
        guard !isSaving else { return }
        isSaving = true

        let session = WorkoutSession(date: Date(), dayType: dayType.rawValue)
        session.completedAt = Date()

        for (index, exercise) in exercises.enumerated() {
            guard index < setWeights.count else { continue }
            let log = ExerciseLog(exerciseId: exercise.id, order: index)

            for setIndex in setWeights[index].indices {
                let weight = setWeights[index][setIndex]
                let reps = setReps[index][setIndex]
                let done = setDone[index][setIndex]
                // Checked sets always count; unchecked ones only when asked to, and never empty placeholders.
                let keep = done || (!checkedOnly && weight > 0)
                guard keep, reps > 0 else { continue }
                log.sets.append(SetLog(setNumber: log.sets.count + 1, weight: weight, reps: reps))
            }

            if !log.sets.isEmpty {
                session.exercises.append(log)
            }
        }

        guard !session.exercises.isEmpty else {
            isSaving = false
            showNothingToSave = true
            return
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

        withAnimation { showSuccess = true }
        onFinish()

        restEndDate = nil
        draftData = nil
        Task {
            try? await Task.sleep(for: .seconds(1.5))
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

#Preview {
    ActiveWorkoutView(dayType: .push) {}
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
