import SwiftUI

enum AppTheme {
    static let accent = Color(red: 0.937, green: 0.267, blue: 0.267)
    static let success = Color(red: 0.133, green: 0.773, blue: 0.369)
    static let warning = Color(red: 0.961, green: 0.620, blue: 0.043)
    static let cardBackground = Color(red: 0.122, green: 0.161, blue: 0.216)
    static let cardBackgroundLighter = Color(red: 0.067, green: 0.094, blue: 0.153)
    static let textSecondary = Color(red: 0.420, green: 0.447, blue: 0.502)
    static let textTertiary = Color(red: 0.294, green: 0.314, blue: 0.388)
    static let sleepPurple = Color(red: 0.655, green: 0.545, blue: 0.980)

    static let cornerRadius: CGFloat = 16
    static let buttonRadius: CGFloat = 12
    static let cardPadding: CGFloat = 16
    static let cardSpacing: CGFloat = 10
}

struct CardModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(AppTheme.cardPadding)
            .background(AppTheme.cardBackground)
            .clipShape(RoundedRectangle(cornerRadius: AppTheme.cornerRadius))
    }
}

extension View {
    func cardStyle() -> some View {
        modifier(CardModifier())
    }
}
