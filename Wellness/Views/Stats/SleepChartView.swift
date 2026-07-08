import SwiftUI
import Charts
import SwiftData

struct SleepChartView: View {
    let entries: [WellnessEntry]

    private var data: [(date: Date, value: Double)] {
        entries
            .filter { $0.sleep > 0 }
            .sorted { $0.date < $1.date }
            .suffix(14)
            .map { (date: $0.date, value: $0.sleep) }
    }

    var body: some View {
        if data.count >= 3 {
            Chart {
                ForEach(Array(data.enumerated()), id: \.offset) { _, point in
                    LineMark(
                        x: .value("Date", point.date),
                        y: .value("Sleep", point.value)
                    )
                    .foregroundStyle(AppTheme.sleepPurple)
                    .interpolationMethod(.catmullRom)

                    PointMark(
                        x: .value("Date", point.date),
                        y: .value("Sleep", point.value)
                    )
                    .foregroundStyle(AppTheme.sleepPurple)
                    .symbolSize(30)
                }
            }
            .chartYScale(domain: .automatic(includesZero: false))
            .frame(height: 180)
        }
    }
}
