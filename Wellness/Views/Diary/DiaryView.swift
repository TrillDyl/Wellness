import SwiftUI
import SwiftData

/// The Diary tab: today's entry up top, then every earlier entry by month.
struct DiaryView: View {
    @Query(sort: \DiaryEntry.date, order: .reverse) private var entries: [DiaryEntry]
    @Query private var weighIns: [WellnessEntry]

    @State private var selectedDay: SelectedDay?

    private var today: Date {
        Calendar.current.startOfDay(for: .now)
    }

    private var weightByDay: [Date: Double] {
        Dictionary(weighIns.filter { $0.bodyweight > 0 }.map { ($0.date, $0.bodyweight) }) { first, _ in first }
    }

    var body: some View {
        let weights = weightByDay
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    todayCard(entry: entries.first { $0.date == today }, weight: weights[today])
                    earlierCard(weights: weights)
                }
                .padding()
            }
            .background(AppTheme.background)
            .navigationTitle("Diary")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button("Today's Entry", systemImage: "square.and.pencil") {
                        selectedDay = SelectedDay(.now)
                    }
                }
            }
            .daySheet($selectedDay)
        }
    }

    // MARK: Today

    private func todayCard(entry: DiaryEntry?, weight: Double?) -> some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                    Text("Today")
                        .font(.title3.bold())
                    Text(today, format: .dateTime.weekday(.wide).month(.wide).day())
                        .font(.footnote)
                        .foregroundStyle(AppTheme.textSecondary)
                }
                Spacer()
                if let weight {
                    Label("\(WorkoutStats.formatWeight(weight)) lb", systemImage: "scalemass.fill")
                        .font(AppTheme.Typography.number)
                        .foregroundStyle(AppTheme.textSecondary)
                }
            }

            if let entry {
                Button {
                    selectedDay = SelectedDay(.now)
                } label: {
                    HStack(alignment: .top, spacing: AppTheme.Spacing.md) {
                        Text(entry.text.isEmpty ? "Photo" : entry.text)
                            .font(.body)
                            .foregroundStyle(AppTheme.textPrimary)
                            .lineLimit(4)
                            .multilineTextAlignment(.leading)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        if let photo = entry.photo {
                            DiaryPhotoImage(data: photo, targetSize: 72)
                                .frame(width: 72, height: 72)
                                .clipShape(.rect(cornerRadius: AppTheme.chipRadius))
                        }
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityHint("Opens today's entry")
            } else {
                Button {
                    selectedDay = SelectedDay(.now)
                } label: {
                    Label("Write Today's Entry", systemImage: "square.and.pencil")
                        .font(.headline)
                        .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                }
                .buttonStyle(.glassProminent)
                .tint(AppTheme.accent)
            }
        }
        .cardStyle()
    }

    // MARK: Earlier

    private func earlierCard(weights: [Date: Double]) -> some View {
        let earlier = entries.filter { $0.date < today }
        return VStack(alignment: .leading, spacing: AppTheme.Spacing.md) {
            Text("Entries")
                .font(.title3.bold())

            if earlier.isEmpty {
                ContentUnavailableView(
                    "No past entries",
                    systemImage: "book.closed",
                    description: Text("Past days show up here. You can also add one by tapping a day in the week strip or a point on the weight chart.")
                )
            } else {
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(byMonth(earlier), id: \.month) { group in
                        Text(group.month, format: .dateTime.month(.wide).year())
                            .font(AppTheme.Typography.sectionHeader)
                            .textCase(.uppercase)
                            .foregroundStyle(AppTheme.textTertiary)
                            .padding(.top, AppTheme.Spacing.md)
                            .padding(.bottom, AppTheme.Spacing.xs)

                        ForEach(group.entries) { entry in
                            Button {
                                selectedDay = SelectedDay(entry.date)
                            } label: {
                                row(entry, weight: weights[entry.date])
                            }
                            .buttonStyle(.plain)

                            if entry.id != group.entries.last?.id {
                                Divider().overlay(AppTheme.separator)
                            }
                        }
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle()
    }

    private func row(_ entry: DiaryEntry, weight: Double?) -> some View {
        HStack(alignment: .top, spacing: AppTheme.Spacing.md) {
            VStack(alignment: .leading, spacing: AppTheme.Spacing.xxs) {
                HStack {
                    Text(entry.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(AppTheme.textPrimary)
                    Spacer()
                    if let weight {
                        Text("\(WorkoutStats.formatWeight(weight)) lb")
                            .font(AppTheme.Typography.number)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                }
                Text(entry.text.isEmpty ? "Photo" : entry.text)
                    .font(.footnote)
                    .foregroundStyle(AppTheme.textSecondary)
                    .lineLimit(2)
                    .multilineTextAlignment(.leading)
            }

            if let photo = entry.photo {
                DiaryPhotoImage(data: photo, targetSize: 44)
                    .frame(width: 44, height: 44)
                    .clipShape(.rect(cornerRadius: AppTheme.chipRadius))
            }
        }
        .padding(.vertical, AppTheme.Spacing.sm)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }

    private func byMonth(_ entries: [DiaryEntry]) -> [(month: Date, entries: [DiaryEntry])] {
        let calendar = Calendar.current
        let grouped = Dictionary(grouping: entries) { calendar.dateInterval(of: .month, for: $0.date)?.start ?? $0.date }
        return grouped
            .map { (month: $0.key, entries: $0.value.sorted { $0.date > $1.date }) }
            .sorted { $0.month > $1.month }
    }
}

#Preview {
    DiaryView()
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
