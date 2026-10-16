import SwiftUI

struct ChecklistItemRow: View {
    let label: String
    /// SF Symbol name
    let icon: String
    let isChecked: Bool
    let onToggle: () -> Void

    var body: some View {
        Button(action: {
            onToggle()
        }) {
            HStack(spacing: 12) {
                ZStack {
                    Circle()
                        .stroke(isChecked ? AppTheme.success : AppTheme.textTertiary, lineWidth: 2)
                        .frame(width: 24, height: 24)
                    if isChecked {
                        Circle()
                            .fill(AppTheme.success)
                            .frame(width: 24, height: 24)
                        Image(systemName: "checkmark")
                            .font(.system(.caption, weight: .bold))
                            .foregroundStyle(.white)
                    }
                }

                Text(label)
                    .font(.body)
                    .foregroundStyle(isChecked ? AppTheme.textSecondary : .white)
                    .strikethrough(isChecked)

                Spacer()

                Image(systemName: icon)
                    .font(.body)
                    .foregroundStyle(isChecked ? AppTheme.textTertiary : AppTheme.textSecondary)
                    .frame(width: 28)
                    .accessibilityHidden(true)
            }
            .padding(.vertical, 8)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.impact(weight: .light), trigger: isChecked)
    }
}
