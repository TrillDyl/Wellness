import SwiftData
import SwiftUI

/// On/off and time for the morning weigh-in reminder, plus when this install expires.
struct ReminderSettingsCard: View {
    @AppStorage(WeighInReminder.enabledKey) private var isEnabled = true
    @AppStorage(WeighInReminder.minutesKey) private var minutes = WeighInReminder.defaultMinutes

    @Query(sort: \WellnessEntry.date, order: .reverse) private var entries: [WellnessEntry]

    private var time: Binding<Date> {
        Binding(
            get: { Calendar.current.startOfDay(for: .now).addingTimeInterval(TimeInterval(minutes * 60)) },
            set: { date in
                let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
                minutes = (parts.hour ?? 6) * 60 + (parts.minute ?? 30)
            }
        )
    }

    private var loggedToday: Bool {
        entries.contains { Calendar.current.isDateInToday($0.date) && $0.bodyweight > 0 }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Label("Reminders", systemImage: "bell.badge")
                .font(.title3.bold())

            Toggle("Morning weigh-in", isOn: $isEnabled)
                .tint(AppTheme.success)

            if isEnabled {
                DatePicker("Time", selection: time, displayedComponents: .hourAndMinute)
                Text("Skipped on days you've already logged your weight.")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textSecondary)
            }

            if let expiry = AppExpiry.date {
                Divider().overlay(AppTheme.separator)
                expiryRow(expiry)
            }
        }
        .cardStyle()
        .task(id: "\(isEnabled)-\(minutes)") {
            await WeighInReminder.reschedule(loggedToday: loggedToday)
        }
    }

    private func expiryRow(_ expiry: Date) -> some View {
        let isSoon = expiry.timeIntervalSinceNow < AppExpiry.warningLead * 2
        return VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
            HStack {
                Text("App expires")
                Spacer()
                Text(expiry, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day().hour().minute())
                    .foregroundStyle(isSoon ? AppTheme.warning : AppTheme.textSecondary)
            }
            Text("You'll get a reminder a day before. Run from Xcode to renew; your data stays.")
                .font(.caption)
                .foregroundStyle(AppTheme.textSecondary)
        }
        .accessibilityElement(children: .combine)
    }
}
