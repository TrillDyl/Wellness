import SwiftData
import SwiftUI

/// Every logged Dupixent dose, plus a way to log one you forgot to mark or remove a mistake.
struct DoseHistorySheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.modelContext) private var modelContext
    @Query(sort: \MedicationDose.date, order: .reverse) private var doses: [MedicationDose]
    @State private var date = Date.now

    private var alreadyLogged: Bool {
        doses.contains { Calendar.current.isDate($0.date, inSameDayAs: date) }
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    DatePicker("Date taken", selection: $date, in: ...Date.now, displayedComponents: .date)
                    Button("Log Dose") {
                        modelContext.insert(MedicationDose(date: date))
                    }
                    .disabled(alreadyLogged)
                } header: {
                    Text("Log a past dose")
                } footer: {
                    Text("The next dose is due \(DoseSchedule.intervalDays) days after your most recent one.")
                }

                Section("History") {
                    if doses.isEmpty {
                        Text("No doses logged yet.")
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    ForEach(Array(doses.enumerated()), id: \.element.id) { index, dose in
                        row(dose, previous: index + 1 < doses.count ? doses[index + 1] : nil)
                    }
                    .onDelete { offsets in
                        for index in offsets { modelContext.delete(doses[index]) }
                    }
                }
            }
            .scrollContentBackground(.hidden)
            .background(AppTheme.background)
            .navigationTitle(DoseSchedule.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }

    private func row(_ dose: MedicationDose, previous: MedicationDose?) -> some View {
        let gap = previous.flatMap {
            Calendar.current.dateComponents([.day], from: $0.date, to: dose.date).day
        }
        return HStack {
            Text(dose.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day().year())
            Spacer()
            if let gap {
                Text("\(gap) day\(gap == 1 ? "" : "s") after last")
                    .font(.footnote)
                    .foregroundStyle(gap > DoseSchedule.intervalDays ? AppTheme.warning : AppTheme.textSecondary)
            }
        }
    }
}
