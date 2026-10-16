import SwiftUI

struct StepperIntInput: View {
    let label: String
    @Binding var value: Int
    var step: Int = 1
    var minimum: Int = 0
    var maximum: Int = 999
    var fieldWidth: CGFloat = 40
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
                .keyboardType(.numberPad)
                .stepperField(width: fieldWidth)
                .accessibilityLabel(accessibilityName)
                .focused($isFocused)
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
        .onChange(of: dismissSignal) { isFocused = false }
        .preference(key: NumberFieldFocusedKey.self, value: isFocused)
        .onChange(of: value) { _, _ in
            if !isFocused { syncText() }
        }
    }

    private func syncText() {
        textValue = "\(value)"
    }
}
