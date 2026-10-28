import SwiftUI
import SwiftData

@main
struct WellnessApp: App {
    init() {
        NotificationRouter.shared.install()
    }

    var body: some Scene {
        WindowGroup {
            ContentView()
                .preferredColorScheme(.dark)
                .modifier(ReminderRefresh())
                .modifier(BackupOnBackground())
        }
        .modelContainer(for: [
            WorkoutSession.self,
            ExerciseLog.self,
            SetLog.self,
            WellnessEntry.self,
            DailyTaskCompletion.self,
            DiaryEntry.self,
            MedicationDose.self
        ])
    }
}
