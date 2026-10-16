import Foundation
import UserNotifications

/// Morning weigh-in reminders. Scheduled one day at a time for the next two weeks so a day
/// you've already logged can be skipped, and rescheduled each time the app opens or you log.
enum WeighInReminder {
    static let enabledKey = "weighInReminderEnabled"
    static let minutesKey = "weighInReminderMinutes"
    static let defaultMinutes = 6 * 60 + 30
    static let route = NotificationRouter.Route.stats.rawValue

    private static let prefix = "weigh-in-"
    private static let daysAhead = 14

    static var isEnabled: Bool {
        UserDefaults.standard.object(forKey: enabledKey) as? Bool ?? true
    }

    static var minutesAfterMidnight: Int {
        UserDefaults.standard.object(forKey: minutesKey) as? Int ?? defaultMinutes
    }

    /// - Parameter loggedToday: skip this morning's reminder because you've already weighed in.
    static func reschedule(loggedToday: Bool) async {
        let center = UNUserNotificationCenter.current()
        let pending = await center.pendingNotificationRequests().map(\.identifier).filter { $0.hasPrefix(prefix) }
        center.removePendingNotificationRequests(withIdentifiers: pending)
        // Clear the old single repeating reminder from earlier versions.
        center.removePendingNotificationRequests(withIdentifiers: ["daily-weigh-in"])

        guard isEnabled,
              (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return }

        let calendar = Calendar.current
        let today = calendar.startOfDay(for: .now)
        let minutes = minutesAfterMidnight

        for offset in 0..<daysAhead {
            guard let day = calendar.date(byAdding: .day, value: offset, to: today),
                  let fireDate = calendar.date(byAdding: .minute, value: minutes, to: day),
                  fireDate > .now else { continue }
            if offset == 0 && loggedToday { continue }

            let content = UNMutableNotificationContent()
            content.title = "Weigh in"
            content.body = "Step on the scale before you eat or drink, then log it in Stats."
            content.sound = .default
            content.userInfo = ["route": route]

            let components = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate)
            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
            let id = prefix + fireDate.formatted(.iso8601.year().month().day())
            try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
    }
}
