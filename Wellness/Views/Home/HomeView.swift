import SwiftUI
import SwiftData

struct HomeView: View {
    @Binding var selectedTab: Int
    @Binding var selectedDayType: DayType?

    @Query(sort: \WellnessEntry.date) private var wellnessEntries: [WellnessEntry]

    private var greeting: String {
        let hour = Calendar.current.component(.hour, from: Date())
        switch hour {
        case 5..<12: return "Good morning"
        case 12..<17: return "Good afternoon"
        default: return "Good evening"
        }
    }

    private var dateString: String {
        let formatter = DateFormatter()
        formatter.dateFormat = "EEEE, MMMM d"
        return formatter.string(from: Date())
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
                        Text(dateString)
                            .font(.subheadline)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    .padding(.horizontal)

                    WeekAtAGlanceView()
                        .cardStyle()
                        .padding(.horizontal)

                    TodaySessionCard(dayType: todayType) {
                        selectedDayType = todayType
                        selectedTab = 1
                    }
                    .padding(.horizontal)

                    DailyChecklistView(dayType: todayType)
                        .padding(.horizontal)

                    QuickStatsRow()
                        .padding(.horizontal)

                    if recentBodyweightData.count >= 3 {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Bodyweight Trend")
                                .font(.headline)
                            MiniLineChart(
                                data: recentBodyweightData,
                                lineColor: AppTheme.accent,
                                height: 140
                            )
                        }
                        .cardStyle()
                        .padding(.horizontal)
                    }
                }
                .padding(.vertical)
            }
            .scrollDismissesKeyboard(.interactively)
            .background(Color.black)
            .navigationTitle("PPL Tracker")
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    private var recentBodyweightData: [(date: Date, value: Double)] {
        wellnessEntries
            .filter { $0.bodyweight > 0 }
            .suffix(14)
            .map { (date: $0.date, value: $0.bodyweight) }
    }
}
