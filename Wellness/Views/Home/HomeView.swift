import SwiftUI
import SwiftData

struct HomeView: View {
    @Binding var selectedTab: Int
    @Binding var selectedDayType: DayType?

    @Query(sort: \WellnessEntry.date) private var wellnessEntries: [WellnessEntry]
    @State private var startTaps = 0

    /// Value-based so Program's own exercise links resolve in this stack.
    private enum Route: Hashable {
        case program
    }

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: Date())
        switch hour {
        case 5..<12: return "Good morning"
        case 12..<17: return "Good afternoon"
        default: return "Good evening"
        }
    }

    private var todayType: DayType {
        DayType.scheduledToday()
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(greeting)
                            .font(.title.bold())
                        Text(Date.now, format: .dateTime.weekday(.wide).month(.wide).day())
                            .font(.subheadline)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    .padding(.horizontal)

                    TodaySessionCard(dayType: todayType) {
                        startTaps += 1
                        selectedDayType = todayType
                        selectedTab = 1
                    }
                    .padding(.horizontal)

                    DoseCard()
                        .padding(.horizontal)

                    WeekAtAGlanceView()
                        .cardStyle()
                        .padding(.horizontal)

                    DailyChecklistView(dayType: todayType)
                        .padding(.horizontal)

                    QuickStatsRow()
                        .padding(.horizontal)

                    if wellnessEntries.filter({ $0.bodyweight > 0 }).count >= 3 {
                        VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
                            Text("Bodyweight Trend")
                                .font(.headline)
                            BodyweightTrendChart(entries: wellnessEntries, height: 140)
                        }
                        .cardStyle()
                        .padding(.horizontal)
                    }
                }
                .padding(.vertical)
            }
            .scrollDismissesKeyboard(.interactively)
            .sensoryFeedback(.impact(weight: .medium), trigger: startTaps)
            .background(AppTheme.background)
            .navigationTitle("PPL Tracker")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    NavigationLink(value: Route.program) {
                        Label("Program", systemImage: "gearshape")
                    }
                }
            }
            .navigationDestination(for: Route.self) { _ in
                ProgramView()
            }
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

#Preview {
    HomeView(selectedTab: .constant(0), selectedDayType: .constant(nil))
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
