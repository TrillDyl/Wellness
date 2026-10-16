import SwiftUI
import SwiftData

/// A logged set with weight and reps editable in place, used by Session Detail's edit mode.
struct EditableSetRow: View {
    @Bindable var set: SetLog
    let weightStep: Double
    let onDelete: () -> Void

    var body: some View {
        HStack(spacing: AppTheme.Spacing.xs) {
            Button("Delete set \(set.setNumber)", systemImage: "minus.circle.fill", role: .destructive, action: onDelete)
                .labelStyle(.iconOnly)
                .font(.title3)
                .foregroundStyle(AppTheme.accent)
                .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
                .buttonStyle(.plain)

            StepperDoubleInput(label: "", value: $set.weight, step: weightStep, decimals: 1, accessibilityName: "Set \(set.setNumber) weight")
            StepperIntInput(label: "", value: $set.reps, minimum: 1, accessibilityName: "Set \(set.setNumber) reps")
        }
    }
}
