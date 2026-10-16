import SwiftUI

/// Day-type symbol sitting in a tinted rounded square.
struct DayBadge: View {
    let dayType: DayType
    var size: CGFloat = 44

    var body: some View {
        Image(systemName: dayType.symbol)
            .font(.system(size: size * 0.45, weight: .semibold))
            .foregroundStyle(dayType.tint)
            .frame(width: size, height: size)
            .background(dayType.tint.opacity(0.16), in: .rect(cornerRadius: size * 0.28))
            .accessibilityHidden(true)
    }
}
