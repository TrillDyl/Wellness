import SwiftUI
import SwiftData

@main
struct WellnessApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.dark)
        }
        .modelContainer(for: [
            WorkoutSession.self,
            ExerciseLog.self,
            SetLog.self,
            WellnessEntry.self,
            DailyTaskCompletion.self
        ])
    }
}
