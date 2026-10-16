import SwiftUI

struct ExerciseCardView: View {
    let exercise: ExerciseDefinition
    let recommendation: OverloadRecommendation
    @Binding var setWeights: [Double]
    @Binding var setReps: [Int]
    @Binding var setDone: [Bool]
    @Binding var isExpanded: Bool
    let onSetComplete: () -> Void

    private var doneCount: Int { setDone.filter(\.self).count }
    private var allDone: Bool { !setDone.isEmpty && doneCount == setDone.count }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Button {
                withAnimation(AppTheme.Motion.standard) {
                    isExpanded.toggle()
                }
            } label: {
                header
            }
            .buttonStyle(.plain)

            if isExpanded {
                expandedContent
                    .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
        .cardStyle()
        .sensoryFeedback(.impact(weight: .light), trigger: setWeights.count)
        .overlay {
            RoundedRectangle(cornerRadius: AppTheme.cornerRadius)
                .strokeBorder(allDone ? AppTheme.success.opacity(0.5) : .clear, lineWidth: 1.5)
        }
    }

    private var statusColor: Color {
        switch recommendation.status {
        case .new: AppTheme.textSecondary
        case .up, .mixed: AppTheme.success
        case .hold, .down: AppTheme.warning
        }
    }

    private var header: some View {
        HStack(spacing: AppTheme.Spacing.md) {
            progressRing

            VStack(alignment: .leading, spacing: AppTheme.Spacing.xs) {
                Text(exercise.name)
                    .font(.headline)
                    .foregroundStyle(AppTheme.textPrimary)

                HStack(spacing: AppTheme.Spacing.sm) {
                    Text(exercise.repRangeText)
                        .font(AppTheme.Typography.number)
                        .foregroundStyle(AppTheme.textSecondary)

                    if let lastSets = recommendation.lastSets, !lastSets.isEmpty {
                        Text(lastSetsText(lastSets))
                            .font(.footnote)
                            .foregroundStyle(AppTheme.textTertiary)
                            .lineLimit(1)
                    }
                }

                Label(recommendation.note, systemImage: statusSymbol)
                    .font(.system(.caption, weight: .medium))
                    .foregroundStyle(statusColor)
            }

            Spacer(minLength: 0)

            Image(systemName: "chevron.down")
                .font(.system(.footnote, weight: .semibold))
                .foregroundStyle(AppTheme.textTertiary)
                .rotationEffect(.degrees(isExpanded ? 180 : 0))
                .accessibilityHidden(true)
        }
        .contentShape(.rect)
    }

    private var statusSymbol: String {
        switch recommendation.status {
        case .new: "sparkles"
        case .up, .mixed: "arrow.up.right"
        case .hold: "equal"
        case .down: "arrow.down.right"
        }
    }

    private var progressRing: some View {
        ZStack {
            Circle()
                .stroke(AppTheme.cardBackgroundLighter, lineWidth: 4)
            Circle()
                .trim(from: 0, to: setDone.isEmpty ? 0 : Double(doneCount) / Double(setDone.count))
                .stroke(AppTheme.success, style: StrokeStyle(lineWidth: 4, lineCap: .round))
                .rotationEffect(.degrees(-90))
            if allDone {
                Image(systemName: "checkmark")
                    .font(.system(.caption, weight: .heavy))
                    .foregroundStyle(AppTheme.success)
            } else {
                Text("\(doneCount)/\(setDone.count)")
                    .font(.system(.caption2, design: .rounded, weight: .bold).monospacedDigit())
                    .foregroundStyle(AppTheme.textSecondary)
            }
        }
        .frame(width: 40, height: 40)
        .animation(AppTheme.Motion.standard, value: doneCount)
        .accessibilityLabel("\(doneCount) of \(setDone.count) sets done")
    }

    private func lastSetsText(_ sets: [LoggedSet]) -> String {
        let allSameWeight = Set(sets.map(\.weight)).count == 1
        if allSameWeight {
            let w = formatWeight(sets.first?.weight ?? 0)
            let repsStr = sets.map { "\($0.reps)" }.joined(separator: ",")
            return "Last \(w) × \(repsStr)"
        }
        let parts = sets.map { "\(formatWeight($0.weight))×\($0.reps)" }
        return "Last \(parts.joined(separator: " "))"
    }

    private func formatWeight(_ w: Double) -> String {
        w.truncatingRemainder(dividingBy: 1) == 0
            ? "\(Int(w))"
            : String(format: "%.1f", w)
    }

    private var expandedContent: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
            Divider()
                .overlay(AppTheme.separator)
                .padding(.vertical, AppTheme.Spacing.sm)

            Text(exercise.notes)
                .font(.footnote)
                .foregroundStyle(AppTheme.textSecondary)

            columnHeaders

            ForEach(setWeights.indices, id: \.self) { index in
                SetInputRow(
                    setNumber: index + 1,
                    weight: $setWeights[index],
                    reps: $setReps[index],
                    isComplete: $setDone[index],
                    weightStep: exercise.weightIncrement,
                    isWeightUp: index < recommendation.targets.count && recommendation.targets[index].status == .up,
                    onComplete: onSetComplete
                )
            }

            HStack(spacing: AppTheme.Spacing.sm) {
                Button("Add Set", systemImage: "plus") {
                    setWeights.append(setWeights.last ?? 0)
                    setReps.append(setReps.last ?? exercise.repRangeMin)
                    setDone.append(false)
                }
                .tint(AppTheme.accent)

                if setWeights.count > 1 {
                    Button("Remove Set", systemImage: "minus") {
                        setWeights.removeLast()
                        setReps.removeLast()
                        setDone.removeLast()
                    }
                    .tint(AppTheme.textSecondary)
                }

                Spacer()

                Label("\(Duration.seconds(exercise.restSeconds).formatted(.time(pattern: .minuteSecond))) rest", systemImage: "timer")
                    .font(.caption)
                    .foregroundStyle(AppTheme.textTertiary)
            }
            .font(.system(.footnote, weight: .semibold))
            .buttonStyle(.bordered)
            .padding(.top, AppTheme.Spacing.xs)
        }
    }

    private var columnHeaders: some View {
        HStack(spacing: AppTheme.Spacing.sm) {
            Text("SET")
                .frame(width: AppTheme.minTapTarget)
            Text("LB")
                .frame(width: AppTheme.minTapTarget * 2 + 64)
            Text("REPS")
                .frame(width: AppTheme.minTapTarget * 2 + 40)
        }
        .font(AppTheme.Typography.chip)
        .tracking(0.8)
        .foregroundStyle(AppTheme.textTertiary)
        .padding(.top, AppTheme.Spacing.xs)
        .accessibilityHidden(true)
    }
}
