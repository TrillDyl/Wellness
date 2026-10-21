import SwiftUI
import SwiftData

/// Every diary note, newest first, with that day's weigh-in beside it.
struct DiaryListCard: View {
    @Query(sort: \DiaryEntry.date, order: .reverse) private var notes: [DiaryEntry]
    @Query private var weighIns: [WellnessEntry]

    @State private var selectedDay: SelectedDay?

    private var weightByDay: [Date: Double] {
        Dictionary(weighIns.filter { $0.bodyweight > 0 }.map { ($0.date, $0.bodyweight) }) { first, _ in first }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            HStack {
                Text("Diary")
                    .font(.title3.bold())
                Spacer()
                Button("Today's Note", systemImage: "square.and.pencil") {
                    selectedDay = SelectedDay(.now)
                }
                .labelStyle(.iconOnly)
                .font(.headline)
                .foregroundStyle(AppTheme.accent)
            }

            if notes.isEmpty {
                Text("Tap a day in the week strip or a point on the weight chart to write a note.")
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
            } else {
                let weights = weightByDay
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(notes) { note in
                        Button {
                            selectedDay = SelectedDay(note.date)
                        } label: {
                            row(note, weight: weights[note.date])
                        }
                        .buttonStyle(.plain)

                        if note.id != notes.last?.id {
                            Divider().overlay(AppTheme.separator)
                        }
                    }
                }
            }
        }
        .cardStyle()
        .daySheet($selectedDay)
    }

    private func row(_ note: DiaryEntry, weight: Double?) -> some View {
        HStack(alignment: .top, spacing: AppTheme.Spacing.md) {
            VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                HStack {
                    Text(note.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(AppTheme.textPrimary)
                    Spacer()
                    if let weight {
                        Text("\(WorkoutStats.formatWeight(weight)) lb")
                            .font(AppTheme.Typography.number)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }
                Text(note.text.isEmpty ? "Photo" : note.text)
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)
            }

            if let photo = note.photo {
                DiaryPhotoImage(data: photo, targetSize: 44)
                    .frame(width: 44, height: 44)
                    .clipShape(.rect(cornerRadius: AppTheme.chipRadius))
            }
        }
        .padding(.vertical, AppTheme.Spacing.sm)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }
}
