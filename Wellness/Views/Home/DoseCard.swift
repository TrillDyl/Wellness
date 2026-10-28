import SwiftData
import SwiftUI

/// Countdown to the next Dupixent dose, with a button to mark today's taken.
struct DoseCard: View {
    @Query(sort: \MedicationDose.date, order: .reverse) private var doses: [MedicationDose]
    @Environment(\.modelContext) private var modelContext
    @State private var showHistory = false
    @State private var markTaps = 0

    private var lastDose: Date? { doses.first?.date }

    private var takenToday: Bool {
        lastDose.map(Calendar.current.isDateInToday) ?? false
    }

    var body: some View {
        let status = DoseSchedule.status(lastDose: lastDose)
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            HStack {
                Label(DoseSchedule.name, systemImage: "syringe.fill")
                    .font(.headline)
                Spacer()
                Button("History") { showHistory = true }
                    .font(.subheadline)
                    .foregroundStyle(AppTheme.textSecondary)
            }

            HStack(spacing: AppTheme.Spacing.lg) {
                ring(status)
                VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                    Text(headline(status))
                        .font(AppTheme.Typography.metric)
                        .foregroundStyle(tint(status))
                    Text(detail(status))
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
                Spacer(minLength: 0)
            }
            .accessibilityElement(children: .combine)

            Button(action: markTaken) {
                Label(takenToday ? "Taken Today" : "Mark Taken", systemImage: takenToday ? "checkmark" : "syringe")
                    .font(.headline)
                    .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
            }
            .buttonStyle(.glassProminent)
            .tint(takenToday ? AppTheme.success : tint(status))
            .disabled(takenToday)
        }
        .cardStyle()
        .sensoryFeedback(.success, trigger: markTaps)
        .sheet(isPresented: $showHistory) {
            DoseHistorySheet()
        }
        .task(id: lastDose) {
            await DoseReminder.reschedule(lastDose: lastDose)
        }
    }

    private func markTaken() {
        guard !takenToday else { return }
        modelContext.insert(MedicationDose(date: .now))
        markTaps += 1
    }

    /// Fills up over the week, so a full red ring means it's time.
    private func ring(_ status: DoseSchedule.Status) -> some View {
        let progress: Double = switch status {
        case .notStarted: 0
        case .dueIn(let days): Double(DoseSchedule.intervalDays - days) / Double(DoseSchedule.intervalDays)
        case .dueToday, .overdue: 1
        }
        return ZStack {
            Circle()
                .stroke(AppTheme.cardBackgroundLighter, lineWidth: 6)
            Circle()
                .trim(from: 0, to: progress)
                .stroke(tint(status), style: StrokeStyle(lineWidth: 6, lineCap: .round))
                .rotationEffect(.degrees(-90))
            Image(systemName: "syringe.fill")
                .font(.title3)
                .foregroundStyle(tint(status))
        }
        .frame(width: 56, height: 56)
        .animation(AppTheme.Motion.standard, value: progress)
        .accessibilityHidden(true)
    }

    private func headline(_ status: DoseSchedule.Status) -> String {
        switch status {
        case .notStarted: "Not started"
        case .dueIn(1): "Tomorrow"
        case .dueIn(let days): "\(days) days"
        case .dueToday: "Due today"
        case .overdue(let days): "\(days) day\(days == 1 ? "" : "s") overdue"
        }
    }

    private func detail(_ status: DoseSchedule.Status) -> String {
        guard let lastDose else { return "Mark your dose to start the 7-day countdown." }
        let format = Date.FormatStyle.dateTime.weekday(.abbreviated).month(.abbreviated).day()
        let due = DoseSchedule.nextDue(after: lastDose).formatted(format)
        let last = lastDose.formatted(format)
        return switch status {
        case .overdue: "Was due \(due) · last taken \(last)"
        default: "Next dose \(due) · last taken \(last)"
        }
    }

    private func tint(_ status: DoseSchedule.Status) -> Color {
        switch status {
        case .notStarted: AppTheme.textSecondary
        case .dueIn(1), .dueToday: AppTheme.warning
        case .dueIn: AppTheme.success
        case .overdue: AppTheme.accent
        }
    }
}

#Preview {
    DoseCard()
        .padding()
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
