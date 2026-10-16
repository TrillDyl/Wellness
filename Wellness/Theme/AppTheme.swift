import SwiftUI

enum AppTheme {
    // MARK: Colors

    static let accent = Color(red: 0.937, green: 0.267, blue: 0.267)
    static let success = Color(red: 0.133, green: 0.773, blue: 0.369)
    static let warning = Color(red: 0.961, green: 0.620, blue: 0.043)
    static let sleepPurple = Color(red: 0.655, green: 0.545, blue: 0.980)

    static let background = Color.black
    static let cardBackground = Color(red: 0.110, green: 0.110, blue: 0.125)
    static let cardBackgroundLighter = Color(red: 0.165, green: 0.165, blue: 0.180)
    static let separator = Color.white.opacity(0.08)

    static let textPrimary = Color.white
    static let textSecondary = Color(red: 0.600, green: 0.600, blue: 0.640)
    static let textTertiary = Color(red: 0.380, green: 0.380, blue: 0.420)

    // MARK: Day colors

    static let push = Color(red: 0.937, green: 0.267, blue: 0.267)
    static let pull = Color(red: 0.231, green: 0.510, blue: 0.965)
    static let legs = Color(red: 0.961, green: 0.620, blue: 0.043)
    static let recovery = Color(red: 0.133, green: 0.773, blue: 0.369)
    static let rest = Color(red: 0.655, green: 0.545, blue: 0.980)

    // MARK: Spacing

    enum Spacing {
        static let xxs: CGFloat = 2
        static let xs: CGFloat = 4
        static let sm: CGFloat = 8
        static let md: CGFloat = 12
        static let lg: CGFloat = 16
        static let xl: CGFloat = 20
        static let xxl: CGFloat = 28
    }

    static let cardPadding: CGFloat = Spacing.lg
    static let cardSpacing: CGFloat = Spacing.md

    // MARK: Shapes

    static let cornerRadius: CGFloat = 20
    static let buttonRadius: CGFloat = 14
    static let chipRadius: CGFloat = 8
    static let minTapTarget: CGFloat = 44

    // MARK: Typography
    // All fonts scale with Dynamic Type. Numbers use rounded, monospaced digits so
    // weights and reps line up and don't jitter as they change.

    enum Typography {
        static let heroNumber = Font.system(.largeTitle, design: .rounded, weight: .bold).monospacedDigit()
        static let metric = Font.system(.title2, design: .rounded, weight: .bold).monospacedDigit()
        static let metricSmall = Font.system(.headline, design: .rounded, weight: .semibold).monospacedDigit()
        static let number = Font.system(.subheadline, design: .rounded, weight: .medium).monospacedDigit()
        static let sectionHeader = Font.system(.footnote, weight: .semibold)
        static let chip = Font.system(.caption, weight: .semibold)
    }

    // MARK: Motion

    enum Motion {
        static let quick = Animation.snappy(duration: 0.2)
        static let standard = Animation.smooth(duration: 0.35)
        static let bouncy = Animation.bouncy(duration: 0.4)
    }
}

struct CardModifier: ViewModifier {
    func body(content: Content) -> some View {
        content
            .padding(AppTheme.cardPadding)
            .background(AppTheme.cardBackground, in: .rect(cornerRadius: AppTheme.cornerRadius))
    }
}

extension View {
    func cardStyle() -> some View {
        modifier(CardModifier())
    }
}
