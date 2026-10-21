import SwiftUI
import SwiftData

struct HistoryView: View {
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]

    @Environment(\.modelContext) private var modelContext
    @State private var sessionToDelete: WorkoutSession?

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    recentSessionsSection
                    DiaryListCard()
                }
                .padding()
            }
            .scrollDismissesKeyboard(.interactively)
            .background(AppTheme.background)
            .navigationTitle("History")
            // Fires for deletes here and from Session Detail.
            .sensoryFeedback(trigger: sessions.count) { old, new in new < old ? .warning : nil }
            .confirmationDialog(
                "Delete this workout?",
                isPresented: Binding(get: { sessionToDelete != nil }, set: { if !$0 { sessionToDelete = nil } }),
                titleVisibility: .visible,
                presenting: sessionToDelete
            ) { session in
                Button("Delete \(DayType(rawValue: session.dayType)?.displayName ?? "") · \(session.date.formatted(.dateTime.month(.abbreviated).day()))", role: .destructive) {
                    modelContext.delete(session)
                }
                Button("Cancel", role: .cancel) {}
            } message: { _ in
                Text("This removes it from History and from future progression targets. It can't be undone.")
            }
            .tint(AppTheme.textPrimary)
            .navigationDestination(for: UUID.self) { id in
                if let session = sessions.first(where: { $0.id == id }) {
                    SessionDetailView(session: session)
                }
            }
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    private var recentSessionsSection: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Text("Sessions")
                .font(.title3.bold())

            if sessions.isEmpty {
                ContentUnavailableView(
                    "No workouts yet",
                    systemImage: "dumbbell",
                    description: Text("Finished workouts show up here.")
                )
            } else {
                let prCounts = WorkoutStats.prCounts(sessions)
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(sessionsByMonth, id: \.month) { group in
                        Text(group.month, format: .dateTime.month(.wide).year())
                            .font(AppTheme.Typography.sectionHeader)
                            .textCase(.uppercase)
                            .foregroundStyle(AppTheme.textTertiary)
                            .padding(.top, AppTheme.Spacing.md)
                            .padding(.bottom, AppTheme.Spacing.xs)

                        ForEach(group.sessions) { session in
                            NavigationLink(value: session.id) {
                                SessionRowView(
                                    session: session,
                                    prCount: prCounts[session.id] ?? 0
                                )
                            }
                            .buttonStyle(.plain)
                            .contextMenu {
                                Button("Delete Workout", systemImage: "trash", role: .destructive) {
                                    sessionToDelete = session
                                }
                            }

                            if session.id != group.sessions.last?.id {
                                Divider().overlay(AppTheme.separator)
                            }
                        }
                    }
                }
            }
        }
        .cardStyle()
    }

    private var sessionsByMonth: [(month: Date, sessions: [WorkoutSession])] {
        let calendar = Calendar.current
        let grouped = Dictionary(grouping: sessions) { session in
            calendar.dateInterval(of: .month, for: session.date)?.start ?? session.date
        }
        return grouped
            .map { (month: $0.key, sessions: $0.value.sorted { $0.date > $1.date }) }
            .sorted { $0.month > $1.month }
    }
}

#Preview {
    HistoryView()
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
