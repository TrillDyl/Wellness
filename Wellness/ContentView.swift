import SwiftUI

struct ContentView: View {
    @State private var selectedTab = 0
    @State private var selectedDayType: DayType?

    var body: some View {
        TabView(selection: $selectedTab) {
            Tab("Home", systemImage: "house.fill", value: 0) {
                HomeView(selectedTab: $selectedTab, selectedDayType: $selectedDayType)
            }

            Tab("Workout", systemImage: "dumbbell.fill", value: 1) {
                WorkoutView(selectedDayType: $selectedDayType)
            }

            Tab("Stats", systemImage: "chart.line.uptrend.xyaxis", value: 2) {
                StatsView()
            }

            Tab("History", systemImage: "clock.fill", value: 3) {
                HistoryView()
            }

            Tab("Program", systemImage: "list.bullet.clipboard.fill", value: 4) {
                ProgramView()
            }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .tint(AppTheme.accent)
    }
}
