import Foundation
import UserNotifications

/// Dupixent reminders: one on the due day, then one each day it stays overdue. Rescheduled
/// whenever a dose is logged or deleted and each time the app opens.
enum DoseReminder {
    static let enabledKey = "doseReminderEnabled"
    static let minutesKey = "doseReminderMinutes"
    static let defaultMinutes = 9 * 60
    static let route = NotificationRouter.Route.home.rawValue

    private static let prefix = "dose-"
    /// Due day plus this many days of overdue nudges.
    private static let daysToRemind = 7

    static var isEnabled: Bool {
        UserDefaults.standard.object(forKey: enabledKey) as? Bool ?? true
    }

    static var minutesAfterMidnight: Int {
        UserDefaults.standard.object(forKey: minutesKey) as? Int ?? defaultMinutes
    }

    static func reschedule(lastDose: Date?) async {
        let center = UNUserNotificationCenter.current()
        let pending = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefix) }
        center.removePendingNotificationRequests(withIdentifiers: pending)

        guard isEnabled, let lastDose,
              (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return }

        let calendar = Calendar.current
        let due = DoseSchedule.nextDue(after: lastDose, calendar: calendar)
        let minutes = minutesAfterMidnight

        for offset in 0..<daysToRemind {
            guard let day = calendar.date(byAdding: .day, value: offset, to: due),
                  let fireDate = calendar.date(byAdding: .minute, value: minutes, to: day),
                  fireDate > .now else { continue }

            let content = UNMutableNotificationContent()
            if offset == 0 {
                content.title = "\(DoseSchedule.name) due today"
                content.body = "Time for your weekly dose. Mark it taken on Home once it's done."
            } else {
                content.title = "\(DoseSchedule.name) overdue"
                content.body = "Your dose is \(offset) day\(offset == 1 ? "" : "s") late. Mark it taken and the next one counts from today."
            }
            content.sound = .default
            content.userInfo = ["route": route]

            let components = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate)
            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
            let id = prefix + fireDate.formatted(.iso8601.year().month().day())
            try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
    }
}
