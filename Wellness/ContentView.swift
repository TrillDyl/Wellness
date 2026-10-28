import SwiftUI

struct ContentView: View {
    @State private var selectedTab = 0
    @State private var selectedDayType: DayType?
    @AppStorage(WorkoutDraft.storageKey) private var draftData: Data?
    private let router = NotificationRouter.shared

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

            Tab("Diary", systemImage: "book.closed.fill", value: 4) {
                DiaryView()
            }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .tint(AppTheme.accent)
        .onChange(of: router.pendingRoute) { _, route in
            guard let route else { return }
            router.pendingRoute = nil
            switch route {
            case .home:
                selectedTab = 0
            case .stats:
                selectedTab = 2
            case .workout:
                selectedTab = 1
                // Reopen the workout you were resting in.
                if let draft = WorkoutDraft.decode(draftData), !draft.isStale {
                    selectedDayType = draft.dayType
                }
            }
        }
    }
}
