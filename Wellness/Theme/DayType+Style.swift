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
