import SwiftData
import SwiftUI

/// Re-plans weigh-in, Dupixent and app-expiry reminders whenever the app comes to the foreground.
struct ReminderRefresh: ViewModifier {
    @Environment(\.scenePhase) private var scenePhase
    @Query(sort: \WellnessEntry.date, order: .reverse) private var entries: [WellnessEntry]
    @Query(sort: \MedicationDose.date, order: .reverse) private var doses: [MedicationDose]

    func body(content: Content) -> some View {
        content.task(id: scenePhase) {
            guard scenePhase == .active else { return }
            let loggedToday = entries.contains { Calendar.current.isDateInToday($0.date) && $0.bodyweight > 0 }
            await WeighInReminder.reschedule(loggedToday: loggedToday)
            await DoseReminder.reschedule(lastDose: doses.first?.date)
            await AppExpiry.reschedule()
        }
    }
}
