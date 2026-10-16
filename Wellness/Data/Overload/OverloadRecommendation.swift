import Foundation

struct OverloadRecommendation: Equatable, Sendable {
    let status: OverloadStatus
    let note: String
    let targets: [SetTarget]
    let lastSets: [LoggedSet]?
}
