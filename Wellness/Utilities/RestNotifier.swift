import Foundation
import UserNotifications

/// Local notification so the end of a rest period reaches the lock screen.
enum RestNotifier {
    private static let identifier = "rest-timer"

    static func requestAuthorization() async {
        _ = try? await UNUserNotificationCenter.current()
            .requestAuthorization(options: [.alert, .sound])
    }

    static func schedule(at date: Date, nextUp: String?) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [identifier])

        let interval = date.timeIntervalSinceNow
        guard interval > 1 else { return }

        let content = UNMutableNotificationContent()
        content.title = "Rest's over"
        content.body = nextUp.map { "Next up: \($0)" } ?? "Time for your next set."
        content.sound = .default
        content.interruptionLevel = .active
        content.userInfo = ["route": NotificationRouter.Route.workout.rawValue]

        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
        center.add(UNNotificationRequest(identifier: identifier, content: content, trigger: trigger))
    }

    static func cancel() {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [identifier])
        center.removeDeliveredNotifications(withIdentifiers: [identifier])
    }
}
