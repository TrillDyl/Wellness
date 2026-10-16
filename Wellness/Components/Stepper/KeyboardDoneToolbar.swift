import SwiftUI

extension EnvironmentValues {
    /// Bumped by the screen's Done button; number fields drop focus when it changes.
    @Entry var keyboardDismissSignal = 0
    /// True while any number field on the screen is being typed into.
    @Entry var isEditingNumberField = false
}

/// Number fields report their focus up through this so the screen knows the keypad is open.
struct NumberFieldFocusedKey: PreferenceKey {
    static let defaultValue = false
    static func reduce(value: inout Bool, nextValue: () -> Bool) {
        value = value || nextValue()
    }
}

/// A Done button pinned above the number pad (which has no return key) for a whole screen.
/// Drawn by the app rather than as a keyboard toolbar item, which iOS 26 wasn't showing here.
struct KeyboardDoneToolbar: ViewModifier {
    @State private var signal = 0
    @State private var isEditing = false

    func body(content: Content) -> some View {
        content
            .environment(\.keyboardDismissSignal, signal)
            .environment(\.isEditingNumberField, isEditing)
            .onPreferenceChange(NumberFieldFocusedKey.self) { isEditing = $0 }
            .safeAreaInset(edge: .bottom) {
                if isEditing {
                    HStack {
                        Spacer()
                        Button("Done") { signal += 1 }
                            .font(.headline)
                            .buttonStyle(.glassProminent)
                            .tint(AppTheme.accent)
                    }
                    .padding(.horizontal)
                    .padding(.bottom, AppTheme.Spacing.sm)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
                }
            }
            .animation(AppTheme.Motion.quick, value: isEditing)
    }
}

/// Removes a view while the number pad is up, e.g. so Finish doesn't crowd the Done button.
struct HiddenWhileTypingNumbers: ViewModifier {
    @Environment(\.isEditingNumberField) private var isEditing

    func body(content: Content) -> some View {
        if !isEditing {
            content
        }
    }
}

extension View {
    func keyboardDoneToolbar() -> some View {
        modifier(KeyboardDoneToolbar())
    }

    func hiddenWhileTypingNumbers() -> some View {
        modifier(HiddenWhileTypingNumbers())
    }
}
