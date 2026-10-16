import SwiftUI
import SwiftData

@main
struct WellnessApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.dark)
                .task { await WeighInReminder.schedule() }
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
