import SwiftUI

struct SetInputRow: View {
    let setNumber: Int
    @Binding var weight: Double
    @Binding var reps: Int
    @Binding var isComplete: Bool
    var weightStep: Double = 5.0
    var isWeightUp = false
    var onComplete: () -> Void = {}

    var body: some View {
        HStack(spacing: AppTheme.Spacing.sm) {
            completeButton

            StepperDoubleInput(label: "", value: $weight, step: weightStep, decimals: 1, accessibilityName: "Set \(setNumber) weight")
                .overlay(alignment: .topTrailing) {
                    if isWeightUp && !isComplete {
                        Image(systemName: "arrow.up.circle.fill")
                            .font(.caption)
                            .foregroundStyle(AppTheme.success)
                            .background(Circle().fill(AppTheme.cardBackground))
                            .offset(x: 4, y: -4)
                            .accessibilityLabel("Weight increased")
                    }
                }
                .opacity(isComplete ? 0.55 : 1)

            StepperIntInput(label: "", value: $reps, minimum: 1, accessibilityName: "Set \(setNumber) reps")
                .opacity(isComplete ? 0.55 : 1)
        }
        .animation(AppTheme.Motion.quick, value: isComplete)
    }

    private var completeButton: some View {
        Button {
            isComplete.toggle()
            if isComplete {
                onComplete()
            }
        } label: {
            ZStack {
                Circle()
                    .fill(isComplete ? AppTheme.success : AppTheme.cardBackgroundLighter)
                if isComplete {
                    Image(systemName: "checkmark")
                        .font(.system(.headline, weight: .heavy))
                        .foregroundStyle(.white)
                        .transition(.scale.combined(with: .opacity))
                } else {
                    Text("\(setNumber)")
                        .font(AppTheme.Typography.metricSmall)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }
            .frame(width: AppTheme.minTapTarget, height: AppTheme.minTapTarget)
        }
        .buttonStyle(.plain)
        .sensoryFeedback(trigger: isComplete) { _, done in .impact(weight: done ? .medium : .light) }
        .accessibilityLabel(isComplete ? "Set \(setNumber) complete" : "Complete set \(setNumber)")
    }
}
