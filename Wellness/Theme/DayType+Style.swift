import SwiftUI

extension DayType {
    var symbol: String {
        switch self {
        case .push: "dumbbell.fill"
        case .pull: "figure.rower"
        case .legs: "figure.strengthtraining.functional"
        case .recovery: "figure.mind.and.body"
        case .rest: "bed.double.fill"
        }
    }

    var tint: Color {
        switch self {
        case .push: AppTheme.push
        case .pull: AppTheme.pull
        case .legs: AppTheme.legs
        case .recovery: AppTheme.recovery
        case .rest: AppTheme.rest
        }
    }
}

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
