import SwiftUI

struct StepperDoubleInput: View {
    let label: String
    @Binding var value: Double
    var step: Double = 5.0
    var minimum: Double = 0
    var maximum: Double = 9999
    var decimals: Int = 1
    var fieldWidth: CGFloat = 64

    @FocusState private var isFocused: Bool
    @State private var textValue: String = ""

    var body: some View {
        StepperShell(label: label, onDecrement: {
            value = max(minimum, value - step)
            syncText()
            isFocused = false
        }, onIncrement: {
            value = min(maximum, value + step)
            syncText()
            isFocused = false
        }) {
            TextField("0", text: $textValue)
                .keyboardType(.decimalPad)
                .stepperField(width: fieldWidth)
                .focused($isFocused)
                .keyboardDoneButton($isFocused)
                .onChange(of: isFocused) { _, focused in
                    if !focused {
                        if let parsed = Double(textValue) {
                            value = min(maximum, max(minimum, parsed))
                        }
                        syncText()
                    }
                }
        }
        .onAppear { syncText() }
        .onChange(of: value) { _, _ in
            if !isFocused { syncText() }
        }
    }

    private func syncText() {
        if decimals == 0 || value.truncatingRemainder(dividingBy: 1) == 0 {
            textValue = "\(Int(value))"
        } else {
            textValue = String(format: "%.\(decimals)f", value)
        }
    }
}

struct StepperIntInput: View {
    let label: String
    @Binding var value: Int
    var step: Int = 1
    var minimum: Int = 0
    var maximum: Int = 999
    var fieldWidth: CGFloat = 40

    @FocusState private var isFocused: Bool
    @State private var textValue: String = ""

    var body: some View {
        StepperShell(label: label, onDecrement: {
            value = max(minimum, value - step)
            syncText()
            isFocused = false
        }, onIncrement: {
            value = min(maximum, value + step)
            syncText()
            isFocused = false
        }) {
            TextField("0", text: $textValue)
                .keyboardType(.numberPad)
                .stepperField(width: fieldWidth)
                .focused($isFocused)
                .keyboardDoneButton($isFocused)
                .onChange(of: isFocused) { _, focused in
                    if !focused {
                        if let parsed = Int(textValue) {
                            value = min(maximum, max(minimum, parsed))
                        }
                        syncText()
                    }
                }
        }
        .onAppear { syncText() }
        .onChange(of: value) { _, _ in
            if !isFocused { syncText() }
        }
    }

    private func syncText() {
        textValue = "\(value)"
    }
}

/// − [field] + in one rounded container, each button a full 44pt tap target.
private struct StepperShell<Field: View>: View {
    let label: String
    let onDecrement: () -> Void
    let onIncrement: () -> Void
    @ViewBuilder let field: Field

    var body: some View {
        HStack(spacing: 0) {
            stepButton("Decrease", systemImage: "minus", action: onDecrement)

            field

            if !label.isEmpty {
                Text(label)
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
                    .padding(.trailing, AppTheme.Spacing.xs)
            }

            stepButton("Increase", systemImage: "plus", action: onIncrement)
        }
        .background(AppTheme.cardBackgroundLighter, in: .rect(cornerRadius: AppTheme.buttonRadius))
    }

    private func stepButton(_ title: String, systemImage: String, action: @escaping () -> Void) -> some View {
        Button {
            action()
            HapticManager.selection()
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

private extension View {
    func keyboardDoneButton(_ focus: FocusState<Bool>.Binding) -> some View {
        toolbar {
            ToolbarItemGroup(placement: .keyboard) {
                Spacer()
                Button("Done") { focus.wrappedValue = false }
                    .bold()
            }
        }
    }

    func stepperField(width: CGFloat) -> some View {
        multilineTextAlignment(.center)
            .font(.system(.title3, design: .rounded, weight: .semibold).monospacedDigit())
            .frame(width: width, height: AppTheme.minTapTarget)
    }
}
