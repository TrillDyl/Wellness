import SwiftUI

struct StepperDoubleInput: View {
    let label: String
    @Binding var value: Double
    var step: Double = 5.0
    var minimum: Double = 0
    var maximum: Double = 9999
    var decimals: Int = 1
    var fieldWidth: CGFloat = 64
    /// What VoiceOver calls this value, e.g. "Set 1 weight".
    var accessibilityName: String = "Value"

    @FocusState private var isFocused: Bool
    @Environment(\.keyboardDismissSignal) private var dismissSignal
    @State private var textValue: String = ""

    var body: some View {
        StepperShell(label: label, accessibilityName: accessibilityName, onDecrement: {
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
                .accessibilityLabel(accessibilityName)
                .focused($isFocused)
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
        .onChange(of: dismissSignal) { isFocused = false }
        .preference(key: NumberFieldFocusedKey.self, value: isFocused)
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
