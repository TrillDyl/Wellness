import Charts
import SwiftData
import SwiftUI

/// Bodyweight over time. The y-axis hugs the data so half-pound changes are visible.
/// Tap a point to open that day; days with a diary note get a ringed point.
struct BodyweightTrendChart: View {
    struct Point: Identifiable {
        let date: Date
        let weight: Double
        var id: Date { date }
    }

    let points: [Point]
    var height: CGFloat = 180

    @Query private var notes: [DiaryEntry]
    @State private var selectedDay: SelectedDay?

    init(entries: [WellnessEntry], height: CGFloat = 180) {
        self.points = entries
            .filter { $0.bodyweight > 0 }
            .sorted { $0.date < $1.date }
            .map { Point(date: $0.date, weight: $0.bodyweight) }
        self.height = height
    }

    private var domain: ClosedRange<Double> {
        let weights = points.map(\.weight)
        let low = (weights.min() ?? 0) - 1, high = (weights.max() ?? 0) + 1
        return low...high
    }

    var body: some View {
        let noteDays = Set(notes.map(\.date))
        Chart(points) { point in
            AreaMark(x: .value("Date", point.date), yStart: .value("Floor", domain.lowerBound), yEnd: .value("Weight", point.weight))
                .foregroundStyle(LinearGradient(colors: [AppTheme.accent.opacity(0.25), .clear], startPoint: .top, endPoint: .bottom))
                .interpolationMethod(.monotone)
            LineMark(x: .value("Date", point.date), y: .value("Weight", point.weight))
                .foregroundStyle(AppTheme.accent)
                .lineStyle(StrokeStyle(lineWidth: 2.5, lineCap: .round))
                .interpolationMethod(.monotone)
            PointMark(x: .value("Date", point.date), y: .value("Weight", point.weight))
                .foregroundStyle(AppTheme.accent)
                .symbolSize(24)
            if noteDays.contains(point.date) {
                PointMark(x: .value("Date", point.date), y: .value("Weight", point.weight))
                    .symbol(.circle.strokeBorder(lineWidth: 2))
                    .foregroundStyle(AppTheme.textPrimary)
                    .symbolSize(110)
            }
        }
        .chartYScale(domain: domain)
        .chartYAxis {
            AxisMarks(position: .trailing, values: .automatic(desiredCount: 3)) {
                AxisGridLine().foregroundStyle(AppTheme.separator)
                AxisValueLabel().foregroundStyle(AppTheme.textSecondary)
            }
        }
        .chartXAxis {
            AxisMarks(values: .automatic(desiredCount: 4)) {
                AxisValueLabel().foregroundStyle(AppTheme.textSecondary)
            }
        }
        .chartOverlay { proxy in
            GeometryReader { geometry in
                Rectangle()
                    .fill(.clear)
                    .contentShape(.rect)
                    .onTapGesture { location in
                        guard let plot = proxy.plotFrame else { return }
                        let x = location.x - geometry[plot].origin.x
                        guard let date: Date = proxy.value(atX: x), let point = nearest(to: date) else { return }
                        selectedDay = SelectedDay(point.date)
                    }
            }
        }
        .frame(height: height)
        .sensoryFeedback(.selection, trigger: selectedDay)
        .daySheet($selectedDay)
        .accessibilityLabel("Bodyweight trend")
    }

    private func nearest(to date: Date) -> Point? {
        points.min { abs($0.date.timeIntervalSince(date)) < abs($1.date.timeIntervalSince(date)) }
    }
}
