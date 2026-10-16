import Foundation
import UserNotifications

/// Repeating 6:30 AM reminder to weigh in fasted.
enum WeighInReminder {
    private static let identifier = "daily-weigh-in"

    static func schedule() async {
        let center = UNUserNotificationCenter.current()
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return }

        let content = UNMutableNotificationContent()
        content.title = "Weigh in"
        content.body = "Step on the scale before you eat or drink, then log it in Stats."
        content.sound = .default

        let trigger = UNCalendarNotificationTrigger(
            dateMatching: DateComponents(hour: 6, minute: 30),
            repeats: true
        )
        // Same identifier replaces any earlier copy, so this is safe to call every launch.
        try? await center.add(UNNotificationRequest(identifier: identifier, content: content, trigger: trigger))
    }
}
