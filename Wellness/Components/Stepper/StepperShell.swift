import SwiftUI

/// − [field] + in one rounded container, each button a full 44pt tap target.
struct StepperShell<Field: View>: View {
    let label: String
    let accessibilityName: String
    let onDecrement: () -> Void
    let onIncrement: () -> Void
    @ViewBuilder let field: Field

    @State private var taps = 0

    var body: some View {
        HStack(spacing: 0) {
            stepButton("Decrease \(accessibilityName)", systemImage: "minus", action: onDecrement)

            field

            if !label.isEmpty {
                Text(label)
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
                    .padding(.trailing, AppTheme.Spacing.xs)
            }

            stepButton("Increase \(accessibilityName)", systemImage: "plus", action: onIncrement)
        }
        .background(AppTheme.cardBackgroundLighter, in: .rect(cornerRadius: AppTheme.buttonRadius))
        .sensoryFeedback(.selection, trigger: taps)
    }

    private func stepButton(_ title: String, systemImage: String, action: @escaping () -> Void) -> some View {
        Button {
            action()
            taps += 1
        } label: {
            Label(title, systemImage: systemImage)
                .labelStyle(.iconOnly)
                .font(.system(.subheadline, weight: .bold))
                .foregroundStyle(AppTheme.textPrimary)
                .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .buttonRepeatBehavior(.enabled)
    }
}

extension View {
    func stepperField(width: CGFloat) -> some View {
        multilineTextAlignment(.center)
            .font(.system(.title3, design: .rounded, weight: .semibold).monospacedDigit())
            .frame(width: width, height: AppTheme.minTapTarget)
    }
}
