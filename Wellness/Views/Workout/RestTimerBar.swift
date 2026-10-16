import SwiftUI

/// Floating rest countdown shown after a set is checked off.
struct RestTimerBar: View {
    @Binding var endDate: Date?
    let totalSeconds: Int
    let tint: Color

    @State private var isFinished = false

    var body: some View {
        if let endDate {
            HStack(spacing: AppTheme.Spacing.md) {
                TimelineView(.periodic(from: .now, by: 0.5)) { context in
                    let remaining = max(0, endDate.timeIntervalSince(context.date))
                    HStack(spacing: AppTheme.Spacing.md) {
                        Gauge(value: remaining, in: 0...Double(max(totalSeconds, 1))) {
                            Image(systemName: "timer")
                        }
                        .gaugeStyle(.accessoryCircularCapacity)
                        .tint(isFinished ? AppTheme.success : tint)
                        .scaleEffect(0.7)
                        .frame(width: 40, height: 40)

                        VStack(alignment: .leading, spacing: 0) {
                            Text(isFinished ? "Rest done — go" : "Rest")
                                .font(.caption)
                                .foregroundStyle(AppTheme.textSecondary)
                            Text(Duration.seconds(remaining.rounded(.up)), format: .time(pattern: .minuteSecond))
                                .font(AppTheme.Typography.metric)
                                .foregroundStyle(isFinished ? AppTheme.success : AppTheme.textPrimary)
                                .contentTransition(.numericText(countsDown: true))
                        }
                    }
                    .accessibilityElement(children: .combine)
                }

                Spacer()

                Button("Subtract 15 seconds", systemImage: "gobackward.15") { adjust(by: -15) }
                    .labelStyle(.iconOnly)
                    .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
                Button("Add 15 seconds", systemImage: "goforward.15") { adjust(by: 15) }
                    .labelStyle(.iconOnly)
                    .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
                Button("Skip rest", systemImage: "xmark") {
                    withAnimation(AppTheme.Motion.standard) { self.endDate = nil }
                }
                .labelStyle(.iconOnly)
                .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
            }
            .font(.title3)
            .foregroundStyle(AppTheme.textPrimary)
            .padding(.horizontal, AppTheme.Spacing.lg)
            .padding(.vertical, AppTheme.Spacing.sm)
            .glassEffect(.regular, in: .capsule)
            .task(id: endDate) { await waitForEnd(endDate) }
        }
    }

    private func adjust(by seconds: TimeInterval) {
        guard let endDate else { return }
        let newEnd = max(Date.now, endDate.addingTimeInterval(seconds))
        isFinished = false
        self.endDate = newEnd
        HapticManager.selection()
    }

    private func waitForEnd(_ end: Date) async {
        isFinished = false
        let delay = end.timeIntervalSinceNow
        if delay > 0 {
            try? await Task.sleep(for: .seconds(delay))
        }
        guard !Task.isCancelled else { return }
        isFinished = true
        HapticManager.notification(.success)
        // Leave the "go" state up briefly, then clear.
        try? await Task.sleep(for: .seconds(8))
        guard !Task.isCancelled else { return }
        withAnimation(AppTheme.Motion.standard) { endDate = nil }
    }
}
