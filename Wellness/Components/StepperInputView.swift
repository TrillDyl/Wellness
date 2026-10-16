import SwiftUI

struct StepperDoubleInput: View {
    let label: String
    @Binding var value: Double
    var step: Double = 5.0
    var minimum: Double = 0
    var maximum: Double = 9999
    var decimals: Int = 1

    @FocusState private var isFocused: Bool
    @State private var textValue: String = ""

    var body: some View {
        HStack(spacing: 8) {
            Button {
                let newValue = max(minimum, value - step)
                value = newValue
                syncText()
                HapticManager.selection()
                isFocused = false
            } label: {
                Image(systemName: "minus")
                    .font(.system(.subheadline, weight: .bold))
                    .frame(width: 40, height: 40)
                    .background(AppTheme.cardBackgroundLighter)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)

            TextField("0", text: $textValue)
                .keyboardType(.decimalPad)
                .multilineTextAlignment(.center)
                .font(.system(.title3, design: .rounded, weight: .semibold).monospacedDigit())
                .frame(width: 70, height: 40)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .focused($isFocused)
                .toolbar {
                    ToolbarItemGroup(placement: .keyboard) {
                        Spacer()
                        Button("Done") {
                            isFocused = false
                        }
                        .fontWeight(.semibold)
                        .tint(AppTheme.accent)
                    }
                }
                .onChange(of: isFocused) { _, focused in
                    if !focused {
                        if let parsed = Double(textValue) {
                            value = min(maximum, max(minimum, parsed))
                        }
                        syncText()
                    }
                }

            Text(label)
                .font(.footnote)
                .foregroundStyle(AppTheme.textSecondary)
                .frame(width: 20, alignment: .leading)

            Button {
                let newValue = min(maximum, value + step)
                value = newValue
                syncText()
                HapticManager.selection()
                isFocused = false
            } label: {
                Image(systemName: "plus")
                    .font(.system(.subheadline, weight: .bold))
                    .frame(width: 40, height: 40)
                    .background(AppTheme.cardBackgroundLighter)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)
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

    @FocusState private var isFocused: Bool
    @State private var textValue: String = ""

    var body: some View {
        HStack(spacing: 8) {
            Button {
                value = max(minimum, value - step)
                syncText()
                HapticManager.selection()
                isFocused = false
            } label: {
                Image(systemName: "minus")
                    .font(.system(.subheadline, weight: .bold))
                    .frame(width: 40, height: 40)
                    .background(AppTheme.cardBackgroundLighter)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)

            TextField("0", text: $textValue)
                .keyboardType(.numberPad)
                .multilineTextAlignment(.center)
                .font(.system(.title3, design: .rounded, weight: .semibold).monospacedDigit())
                .frame(width: 50, height: 40)
                .background(Color.black.opacity(0.3))
                .clipShape(RoundedRectangle(cornerRadius: 8))
                .focused($isFocused)
                .toolbar {
                    ToolbarItemGroup(placement: .keyboard) {
                        Spacer()
                        Button("Done") {
                            isFocused = false
                        }
                        .fontWeight(.semibold)
                        .tint(AppTheme.accent)
                    }
                }
                .onChange(of: isFocused) { _, focused in
                    if !focused {
                        if let parsed = Int(textValue) {
                            value = min(maximum, max(minimum, parsed))
                        }
                        syncText()
                    }
                }

            if !label.isEmpty {
                Text(label)
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
                    .frame(width: 20, alignment: .leading)
            }

            Button {
                value = min(maximum, value + step)
                syncText()
                HapticManager.selection()
                isFocused = false
            } label: {
                Image(systemName: "plus")
                    .font(.system(.subheadline, weight: .bold))
                    .frame(width: 40, height: 40)
                    .background(AppTheme.cardBackgroundLighter)
                    .clipShape(RoundedRectangle(cornerRadius: 8))
            }
            .buttonStyle(.plain)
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
