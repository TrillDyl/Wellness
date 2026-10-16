import SwiftUI

struct SetInputRow: View {
    let setNumber: Int
    @Binding var weight: Double
    @Binding var reps: Int
    var weightStep: Double = 5.0

    var body: some View {
        HStack(spacing: 8) {
            Text("S\(setNumber)")
                .font(.system(.footnote, design: .rounded, weight: .semibold).monospacedDigit())
                .foregroundStyle(AppTheme.textSecondary)
                .frame(width: 28)

            StepperDoubleInput(label: "lb", value: $weight, step: weightStep, decimals: 1)

            Text("×")
                .font(.system(.callout, weight: .bold))
                .foregroundStyle(AppTheme.textSecondary)

            StepperIntInput(label: "", value: $reps, minimum: 1)
        }
        .padding(.vertical, 4)
    }
}
