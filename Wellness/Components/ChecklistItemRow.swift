import SwiftUI

struct ChecklistItemRow: View {
    let label: String
    let icon: String
    let isChecked: Bool
    let onToggle: () -> Void

    var body: some View {
        Button(action: {
            onToggle()
            HapticManager.impact(.light)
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
                            .font(.system(size: 12, weight: .bold))
                            .foregroundStyle(.white)
                    }
                }

                Text(label)
                    .font(.body)
                    .foregroundStyle(isChecked ? AppTheme.textSecondary : .white)
                    .strikethrough(isChecked)

                Spacer()

                Text(icon)
                    .font(.title3)
            }
            .padding(.vertical, 8)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}
