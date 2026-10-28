import Foundation
import Observation
import UserNotifications

/// Turns a tapped notification into a destination the app navigates to.
@Observable
final class NotificationRouter: NSObject, UNUserNotificationCenterDelegate {
    enum Route: String {
        case workout
        case stats
        case home
    }

    static let shared = NotificationRouter()

    var pendingRoute: Route?

    /// Call once at launch; the notification center only keeps a weak reference.
    func install() {
        UNUserNotificationCenter.current().delegate = self
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse) async {
        let raw = response.notification.request.content.userInfo["route"] as? String
        await MainActor.run {
            pendingRoute = raw.flatMap(Route.init(rawValue:))
        }
    }

    /// The rest timer is already on screen in the app, so only show the weigh-in banner in the foreground.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
        let raw = notification.request.content.userInfo["route"] as? String
        return raw == Route.workout.rawValue ? [] : [.banner, .sound]
    }
}
