import SwiftUI

struct ExerciseCardView: View {
    let exercise: ExerciseDefinition
    let recommendation: OverloadRecommendation
    @Binding var setWeights: [Double]
    @Binding var setReps: [Int]
    @State private var isExpanded = false

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button {
                withAnimation(.easeInOut(duration: 0.25)) {
                    isExpanded.toggle()
                }
            } label: {
                collapsedContent
            }
            .buttonStyle(.plain)

            if isExpanded {
                expandedContent
                    .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
        .cardStyle()
    }

    private var statusColor: Color {
        switch recommendation.status {
        case .new: AppTheme.textSecondary
        case .up: AppTheme.success
        case .hold: AppTheme.warning
        }
    }

    private var collapsedContent: some View {
        HStack(spacing: 12) {
            Circle()
                .fill(statusColor)
                .frame(width: 10, height: 10)

            VStack(alignment: .leading, spacing: 4) {
                Text(exercise.name)
                    .font(.system(size: 16, weight: .semibold))
                    .foregroundStyle(.white)

                HStack(spacing: 12) {
                    Text(exercise.repRangeText)
                        .font(.system(size: 13))
                        .foregroundStyle(AppTheme.textSecondary)

                    if let lastSets = recommendation.lastSets, !lastSets.isEmpty {
                        let lastWeight = lastSets.first?.weight ?? 0
                        let repsStr = lastSets.map { "\($0.reps)" }.joined(separator: ",")
                        let weightStr = lastWeight.truncatingRemainder(dividingBy: 1) == 0
                            ? "\(Int(lastWeight))"
                            : String(format: "%.1f", lastWeight)
                        Text("Last: \(weightStr)lb × \(repsStr)")
                            .font(.system(size: 13))
                            .foregroundStyle(AppTheme.textTertiary)
                    }
                }

                Text(recommendation.note)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(statusColor)
            }

            Spacer()

            Image(systemName: isExpanded ? "chevron.up" : "chevron.down")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(AppTheme.textTertiary)
        }
    }

    private var expandedContent: some View {
        VStack(alignment: .leading, spacing: 12) {
            Divider()
                .background(AppTheme.textTertiary)

            Text(exercise.notes)
                .font(.system(size: 13, weight: .regular))
                .italic()
                .foregroundStyle(AppTheme.textSecondary)

            ForEach(setWeights.indices, id: \.self) { index in
                SetInputRow(
                    setNumber: index + 1,
                    weight: $setWeights[index],
                    reps: $setReps[index],
                    weightStep: exercise.weightIncrement
                )
            }

            HStack(spacing: 12) {
                Button {
                    let lastWeight = setWeights.last ?? 0
                    let lastReps = setReps.last ?? exercise.repRangeMin
                    setWeights.append(lastWeight)
                    setReps.append(lastReps)
                    HapticManager.impact(.light)
                } label: {
                    Label("Add Set", systemImage: "plus")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(AppTheme.accent)
                }

                if setWeights.count > 1 {
                    Button {
                        setWeights.removeLast()
                        setReps.removeLast()
                        HapticManager.impact(.light)
                    } label: {
                        Label("Remove Set", systemImage: "minus")
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }
            }
            .padding(.top, 4)
        }
        .padding(.top, 8)
    }
}
