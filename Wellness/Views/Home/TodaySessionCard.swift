import SwiftUI
import SwiftData

struct TodaySessionCard: View {
    let dayType: DayType
    let onStart: () -> Void

    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @AppStorage(WorkoutDraft.storageKey) private var draftData: Data?

    /// An unfinished workout for today's day type, if there is one to pick back up.
    private var resumableDraft: WorkoutDraft? {
        guard let draft = WorkoutDraft.decode(draftData),
              draft.dayType == dayType, !draft.isStale, draft.hasProgress else { return nil }
        return draft
    }

    private var exercises: [ExerciseDefinition] {
        ExerciseCatalog.exercises(for: dayType)
    }

    private var isTrainingDay: Bool {
        dayType == .push || dayType == .pull || dayType == .legs
    }

    private var completedToday: Bool {
        let today = Calendar.current.startOfDay(for: .now)
        return sessions.contains { $0.dayType == dayType.rawValue && $0.date == today && $0.completedAt != nil }
    }

    private var lastSessionDate: Date? {
        let today = Calendar.current.startOfDay(for: .now)
        return sessions.first { $0.dayType == dayType.rawValue && $0.date < today }?.date
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.lg) {
            header

            if isTrainingDay {
                exercisePreview
            }

            if dayType != .rest {
                startButton
            }
        }
        .padding(AppTheme.Spacing.xl)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(background, in: .rect(cornerRadius: AppTheme.cornerRadius))
    }

    private var header: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: AppTheme.Spacing.xs) {
                Text("TODAY")
                    .font(AppTheme.Typography.sectionHeader)
                    .tracking(1.2)
                    .foregroundStyle(.white.opacity(0.7))
                Text(dayType.displayName)
                    .font(.system(.largeTitle, design: .rounded, weight: .heavy))
                    .foregroundStyle(.white)
                Text(dayType.description)
                    .font(.subheadline)
                    .foregroundStyle(.white.opacity(0.8))
            }

            Spacer()

            Image(systemName: completedToday ? "checkmark.circle.fill" : dayType.symbol)
                .font(.system(size: 44, weight: .semibold))
                .foregroundStyle(.white.opacity(0.9))
                .contentTransition(.symbolEffect(.replace))
                .accessibilityHidden(true)
        }
    }

    private var exercisePreview: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
            ForEach(exercises.prefix(3)) { exercise in
                HStack {
                    Text(exercise.name)
                        .font(.subheadline)
                        .lineLimit(1)
                    Spacer()
                    Text(exercise.repRangeText)
                        .font(AppTheme.Typography.number)
                }
                .foregroundStyle(.white.opacity(0.9))
            }

            HStack {
                if exercises.count > 3 {
                    Text("+\(exercises.count - 3) more")
                }
                Spacer()
                if let lastSessionDate {
                    Text("Last: \(lastSessionDate, format: .relative(presentation: .named))")
                }
            }
            .font(.footnote)
            .foregroundStyle(.white.opacity(0.65))
        }
        .padding(AppTheme.Spacing.md)
        .background(.black.opacity(0.18), in: .rect(cornerRadius: AppTheme.buttonRadius))
    }

    private var startButton: some View {
        Button(action: onStart) {
            Label(startTitle, systemImage: resumableDraft != nil ? "arrow.uturn.forward" : (completedToday ? "checkmark" : "play.fill"))
                .font(.headline)
                .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
        }
        .buttonStyle(.glassProminent)
        .tint(.white.opacity(0.25))
    }

    private var startTitle: String {
        if let draft = resumableDraft {
            let done = draft.exercises.reduce(0) { $0 + $1.done.filter(\.self).count }
            let total = draft.exercises.reduce(0) { $0 + $1.done.count }
            return "Resume \(dayType.displayName) · \(done)/\(total) sets"
        }
        return completedToday ? "Completed — start another" : "Start \(dayType.displayName)"
    }

    private var background: some ShapeStyle {
        LinearGradient(
            colors: [dayType.tint, dayType.tint.mix(with: .black, by: 0.45)],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
    }
}
