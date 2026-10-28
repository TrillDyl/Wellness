import SwiftUI
import SwiftData

struct WorkoutView: View {
    @Binding var selectedDayType: DayType?
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @State private var activeWorkoutType: DayType?
    @State private var showRecovery = false
    @State private var finisherAfterLift = false
    @State private var pendingType: DayType?
    @AppStorage(WorkoutDraft.storageKey) private var draftData: Data?
    @Query private var todayCompletions: [DailyTaskCompletion]

    init(selectedDayType: Binding<DayType?>) {
        _selectedDayType = selectedDayType
        let today = Calendar.current.startOfDay(for: .now)
        _todayCompletions = Query(filter: #Predicate<DailyTaskCompletion> { $0.date == today })
    }

    private var finisherDoneToday: Bool {
        let done = Set(todayCompletions.map(\.taskId))
        return RecoveryItem.items.allSatisfy { done.contains($0.id) }
    }

    private var resumableDraft: WorkoutDraft? {
        guard let draft = WorkoutDraft.decode(draftData), !draft.isStale, draft.hasProgress else { return nil }
        return draft
    }

    private var todayType: DayType {
        DayType.scheduledToday()
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Start Workout")
                            .font(.title2.bold())
                        Text("Today's schedule: \(todayType.displayName)")
                            .font(.subheadline)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal)

                    if let draft = resumableDraft {
                        resumeBanner(draft)
                            .padding(.horizontal)
                    }

                    ForEach([DayType.push, .pull, .legs, .recovery], id: \.self) { type in
                        dayTypeButton(type)
                            .padding(.horizontal)
                    }
                }
                .padding(.vertical)
            }
            .background(AppTheme.background)
            .navigationTitle("Workout")
            .sensoryFeedback(trigger: activeWorkoutType) { _, type in type != nil ? .impact(weight: .medium) : nil }
            .navigationBarTitleDisplayMode(.inline)
            .fullScreenCover(item: $activeWorkoutType, onDismiss: {
                // A saved lift rolls straight into the daily finisher, unless it's already done today.
                if finisherAfterLift {
                    finisherAfterLift = false
                    showRecovery = true
                }
            }) { type in
                ActiveWorkoutView(dayType: type, onFinish: { finisherAfterLift = !finisherDoneToday }) {
                    activeWorkoutType = nil
                }
            }
            .confirmationDialog(
                "Discard your unfinished \(resumableDraft?.dayType.displayName ?? "") workout?",
                isPresented: Binding(get: { pendingType != nil }, set: { if !$0 { pendingType = nil } }),
                titleVisibility: .visible,
                presenting: pendingType
            ) { type in
                Button("Discard and Start \(type.displayName)", role: .destructive) {
                    draftData = nil
                    activeWorkoutType = type
                }
                Button("Cancel", role: .cancel) {}
            }
            .tint(AppTheme.textPrimary)
            .fullScreenCover(isPresented: $showRecovery) {
                RecoveryView { showRecovery = false }
            }
            .onAppear {
                if let selected = selectedDayType {
                    selectedDayType = nil
                    start(selected)
                }
            }
            .onChange(of: selectedDayType) { _, newValue in
                if let selected = newValue {
                    selectedDayType = nil
                    start(selected)
                }
            }
        }
    }

    private func start(_ type: DayType) {
        switch type {
        case .rest:
            return
        case .recovery:
            showRecovery = true
        default:
            if let draft = resumableDraft, draft.dayType != type {
                pendingType = type
            } else {
                activeWorkoutType = type
            }
        }
    }

    private func resumeBanner(_ draft: WorkoutDraft) -> some View {
        let done = draft.exercises.reduce(0) { $0 + $1.done.filter(\.self).count }
        let total = draft.exercises.reduce(0) { $0 + $1.done.count }
        return Button {
            activeWorkoutType = draft.dayType
        } label: {
            HStack(spacing: AppTheme.Spacing.md) {
                DayBadge(dayType: draft.dayType, size: 44)
                VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                    Text("Unfinished \(draft.dayType.displayName)")
                        .font(.headline)
                    Text("\(done)/\(total) sets · started \(draft.startedAt, format: .relative(presentation: .named))")
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
                Spacer()
                Text("Resume")
                    .font(.headline)
                    .foregroundStyle(draft.dayType.tint)
            }
            .padding(AppTheme.Spacing.lg)
            .background(draft.dayType.tint.opacity(0.15), in: .rect(cornerRadius: AppTheme.cornerRadius))
            .overlay {
                RoundedRectangle(cornerRadius: AppTheme.cornerRadius)
                    .strokeBorder(draft.dayType.tint.opacity(0.5), lineWidth: 1.5)
            }
        }
        .buttonStyle(.plain)
    }

    private func dayTypeButton(_ type: DayType) -> some View {
        let isToday = type == todayType
        let lastSession = sessions.first { $0.dayType == type.rawValue }

        return Button {
            start(type)
        } label: {
            HStack(spacing: 16) {
                DayBadge(dayType: type, size: 48)

                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(type.displayName)
                            .font(.headline)
                            .foregroundStyle(.white)
                        if isToday {
                            Text("Today")
                                .font(.system(.caption, weight: .semibold))
                                .foregroundStyle(.white)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 2)
                                .background(AppTheme.accent)
                                .clipShape(Capsule())
                        }
                    }
                    Text(type.description)
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.textSecondary)
                    if let last = lastSession {
                        Text("Last: \(last.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())")
                            .font(.caption)
                            .foregroundStyle(AppTheme.textTertiary)
                    }
                }

                Spacer()

                Image(systemName: "play.fill")
                    .font(.title3)
                    .foregroundStyle(isToday ? AppTheme.accent : AppTheme.textTertiary)
            }
            .padding(16)
            .background(isToday ? AppTheme.accent.opacity(0.15) : AppTheme.cardBackground)
            .overlay(
                RoundedRectangle(cornerRadius: AppTheme.cornerRadius)
                    .stroke(isToday ? AppTheme.accent.opacity(0.5) : Color.clear, lineWidth: 1.5)
            )
            .clipShape(RoundedRectangle(cornerRadius: AppTheme.cornerRadius))
        }
        .buttonStyle(.plain)
    }
}

#Preview {
    WorkoutView(selectedDayType: .constant(nil))
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
