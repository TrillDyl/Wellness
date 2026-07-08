import SwiftUI

struct ContentView: View {
    @State private var selectedTab = 0
    @State private var selectedDayType: DayType?

    var body: some View {
        TabView(selection: $selectedTab) {
            HomeView(selectedTab: $selectedTab, selectedDayType: $selectedDayType)
                .tabItem {
                    Label("Home", systemImage: "house.fill")
                }
                .tag(0)

            WorkoutView(selectedDayType: $selectedDayType)
                .tabItem {
                    Label("Workout", systemImage: "dumbbell.fill")
                }
                .tag(1)

            StatsView()
                .tabItem {
                    Label("Stats", systemImage: "chart.line.uptrend.xyaxis")
                }
                .tag(2)

            HistoryView()
                .tabItem {
                    Label("History", systemImage: "clock.fill")
                }
                .tag(3)

            ProgramView()
                .tabItem {
                    Label("Program", systemImage: "list.bullet.clipboard.fill")
                }
                .tag(4)
        }
        .tint(AppTheme.accent)
    }
}
