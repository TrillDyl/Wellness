import SwiftUI
import Charts
import SwiftData

struct BodyweightChartView: View {
    let entries: [WellnessEntry]

    private var data: [(date: Date, value: Double)] {
        entries
            .filter { $0.bodyweight > 0 }
            .sorted { $0.date < $1.date }
            .suffix(30)
            .map { (date: $0.date, value: $0.bodyweight) }
    }

    var body: some View {
        if data.count >= 3 {
            Chart {
                ForEach(Array(data.enumerated()), id: \.offset) { _, point in
                    LineMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.value)
                    )
                    .foregroundStyle(AppTheme.accent)
                    .interpolationMethod(.catmullRom)

                    PointMark(
                        x: .value("Date", point.date),
                        y: .value("Weight", point.value)
                    )
                    .foregroundStyle(AppTheme.accent)
                    .symbolSize(30)
                }
            }
            .chartYScale(domain: .automatic(includesZero: false))
            .frame(height: 200)
        }
    }
}
