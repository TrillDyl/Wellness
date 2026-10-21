import Foundation
import UserNotifications

/// Free-account installs stop launching when their provisioning profile expires (7 days).
/// Reads that date from the profile Xcode embeds in the app and reminds you a day before.
enum AppExpiry {
    private static let notificationID = "app-expiry"
    static let warningLead: TimeInterval = 24 * 60 * 60

    /// Nil in the simulator and in App Store or TestFlight builds, which have no embedded profile.
    static let date: Date? = {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url) else { return nil }
        return expirationDate(inProfile: data)
    }()

    /// The profile is a signed blob with a plain XML plist inside; pull that out and read ExpirationDate.
    nonisolated static func expirationDate(inProfile data: Data) -> Date? {
        guard let start = data.range(of: Data("<?xml".utf8)),
              let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex),
              let plist = try? PropertyListSerialization.propertyList(from: data[start.lowerBound..<end.upperBound], format: nil),
              let dict = plist as? [String: Any] else { return nil }
        return dict["ExpirationDate"] as? Date
    }

    /// Replaces the reminder with one for the current install. Reinstalling moves the date forward.
    static func reschedule() async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [notificationID])

        guard let date else { return }
        let fireDate = date.addingTimeInterval(-warningLead)
        guard fireDate > .now,
              (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return }

        let content = UNMutableNotificationContent()
        content.title = "App expires tomorrow"
        content.body = "Wellness stops opening at \(date.formatted(date: .omitted, time: .shortened)) tomorrow. Plug in and hit Run in Xcode to renew it."
        content.sound = .default

        let components = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: fireDate)
        let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
        try? await center.add(UNNotificationRequest(identifier: notificationID, content: content, trigger: trigger))
    }
}
