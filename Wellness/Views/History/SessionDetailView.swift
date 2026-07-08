import SwiftUI

struct SessionDetailView: View {
    let session: WorkoutSession

    private var dayType: DayType {
        DayType(rawValue: session.dayType) ?? .push
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack {
                    Text(dayType.icon)
                        .font(.largeTitle)
                    VStack(alignment: .leading) {
                        Text(dayType.displayName)
                            .font(.title2.bold())
                        Text(session.date, format: .dateTime.weekday(.wide).month(.wide).day().year())
                            .font(.subheadline)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }

                ForEach(session.exercises.sorted { $0.order < $1.order }) { log in
                    exerciseDetail(log)
                }
            }
            .padding()
        }
        .background(Color.black)
        .navigationTitle("Session Detail")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func exerciseDetail(_ log: ExerciseLog) -> some View {
        let exercise = ExerciseCatalog.exercise(byId: log.exerciseId)

        return VStack(alignment: .leading, spacing: 8) {
            Text(exercise?.name ?? log.exerciseId)
                .font(.headline)

            ForEach(log.sortedSets) { set in
                HStack {
                    Text("Set \(set.setNumber)")
                        .font(.system(size: 13))
                        .foregroundStyle(AppTheme.textSecondary)
                        .frame(width: 50, alignment: .leading)

                    let weightStr = set.weight.truncatingRemainder(dividingBy: 1) == 0
                        ? "\(Int(set.weight))"
                        : String(format: "%.1f", set.weight)
                    Text("\(weightStr) lb × \(set.reps) reps")
                        .font(.system(size: 14, weight: .medium, design: .monospaced))
                }
            }
        }
        .cardStyle()
    }
}
