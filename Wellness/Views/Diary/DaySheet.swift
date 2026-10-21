import PhotosUI
import SwiftUI
import SwiftData

/// A day picked from the week strip, the weight chart or the diary list.
struct SelectedDay: Identifiable, Hashable {
    let date: Date
    var id: Date { date }

    init(_ date: Date) {
        self.date = Calendar.current.startOfDay(for: date)
    }
}

extension View {
    /// Presents the day sheet for whichever day is set.
    func daySheet(_ day: Binding<SelectedDay?>) -> some View {
        sheet(item: day) { day in
            DaySheet(date: day.date)
        }
    }
}

/// One day: that morning's weigh-in, the workout, and the diary note with an optional photo.
/// The note saves as you type.
struct DaySheet: View {
    let date: Date

    @Query private var weighIns: [WellnessEntry]
    @Query private var sessions: [WorkoutSession]
    @Query private var notes: [DiaryEntry]
    @Environment(\.modelContext) private var modelContext
    @Environment(\.dismiss) private var dismiss

    @State private var text = ""
    @State private var pickedPhoto: PhotosPickerItem?
    @State private var isLoadingPhoto = false
    @State private var showFullPhoto = false
    @FocusState private var isWriting: Bool

    init(date: Date) {
        let start = Calendar.current.startOfDay(for: date)
        let end = Calendar.current.date(byAdding: .day, value: 1, to: start) ?? start
        self.date = start
        _weighIns = Query(filter: #Predicate<WellnessEntry> { $0.date >= start && $0.date < end && $0.bodyweight > 0 })
        _sessions = Query(filter: #Predicate<WorkoutSession> { $0.date >= start && $0.date < end }, sort: \.date)
        _notes = Query(filter: #Predicate<DiaryEntry> { $0.date == start })
    }

    private var note: DiaryEntry? { notes.first }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: AppTheme.cardSpacing) {
                    linkedRow
                    noteCard
                }
                .padding()
            }
            .scrollDismissesKeyboard(.interactively)
            .background(AppTheme.background)
            .navigationTitle(date.formatted(.dateTime.weekday(.wide).month(.abbreviated).day()))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done", systemImage: "checkmark") { dismiss() }
                }
            }
            .navigationDestination(for: UUID.self) { id in
                if let session = sessions.first(where: { $0.id == id }) {
                    SessionDetailView(session: session)
                }
            }
        }
        .presentationDetents([.medium, .large])
        .presentationDragIndicator(.visible)
        .onAppear { text = note?.text ?? "" }
        .onChange(of: text) { _, newValue in save(newValue) }
        .onChange(of: pickedPhoto) { _, item in loadPhoto(item) }
        .fullScreenCover(isPresented: $showFullPhoto) {
            if let photo = note?.photo {
                fullPhoto(photo)
            }
        }
    }

    // MARK: Linked data

    private var linkedRow: some View {
        HStack(spacing: AppTheme.cardSpacing) {
            weightTile
            ForEach(sessions) { session in
                NavigationLink(value: session.id) {
                    workoutTile(session)
                }
                .buttonStyle(.plain)
            }
            if sessions.isEmpty {
                tile(symbol: "dumbbell", title: "No workout", value: nil, tint: AppTheme.textTertiary)
            }
        }
        .fixedSize(horizontal: false, vertical: true)
    }

    @ViewBuilder
    private var weightTile: some View {
        if let weighIn = weighIns.first {
            tile(symbol: "scalemass.fill", title: "Weigh-in",
                 value: "\(WorkoutStats.formatWeight(weighIn.bodyweight)) lb", tint: AppTheme.accent)
        } else {
            tile(symbol: "scalemass", title: "No weigh-in", value: nil, tint: AppTheme.textTertiary)
        }
    }

    private func workoutTile(_ session: WorkoutSession) -> some View {
        let dayType = DayType(rawValue: session.dayType) ?? .push
        let sets = WorkoutStats.setCount(of: session)
        return tile(symbol: dayType.symbol, title: dayType.displayName,
                    value: "\(sets) \(sets == 1 ? "set" : "sets")", tint: dayType.tint, showsChevron: true)
    }

    private func tile(symbol: String, title: String, value: String?, tint: Color, showsChevron: Bool = false) -> some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.xs) {
            HStack {
                Image(systemName: symbol)
                    .font(.system(.footnote, weight: .semibold))
                    .foregroundStyle(tint)
                    .frame(height: 20)
                Spacer(minLength: 0)
                if showsChevron {
                    Image(systemName: "chevron.right")
                        .font(.system(.caption, weight: .semibold))
                        .foregroundStyle(AppTheme.textTertiary)
                }
            }
            Text(title)
                .font(.footnote)
                .foregroundStyle(AppTheme.textSecondary)
            Text(value ?? "—")
                .font(AppTheme.Typography.metricSmall)
                .foregroundStyle(value == nil ? AppTheme.textTertiary : AppTheme.textPrimary)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        .cardStyle()
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
    }

    // MARK: Note

    private var noteCard: some View {
        VStack(alignment: .leading, spacing: AppTheme.Spacing.sm) {
            HStack {
                Text("Note")
                    .font(.headline)
                Spacer()
                if let note {
                    Text("Edited \(note.updatedAt.formatted(.relative(presentation: .named)))")
                        .font(.caption)
                        .foregroundStyle(AppTheme.textTertiary)
                }
            }

            TextField("How did today go?", text: $text, axis: .vertical)
                .lineLimit(note?.photo == nil ? 6... : 2...)
                .focused($isWriting)
                .foregroundStyle(AppTheme.textPrimary)
                .contentShape(.rect)
                .onTapGesture { isWriting = true }

            photoSection
        }
        .cardStyle()
    }

    // MARK: Photo

    @ViewBuilder
    private var photoSection: some View {
        if let photo = note?.photo {
            DiaryPhotoImage(data: photo)
                .frame(maxWidth: .infinity)
                .frame(height: 240)
                .clipShape(.rect(cornerRadius: AppTheme.buttonRadius))
                .contentShape(.rect)
                .onTapGesture { showFullPhoto = true }
                .overlay(alignment: .topTrailing) {
                    Menu {
                        PhotosPicker(selection: $pickedPhoto, matching: .images) {
                            Label("Replace Photo", systemImage: "photo")
                        }
                        Button("Remove Photo", systemImage: "trash", role: .destructive) {
                            setPhoto(nil)
                        }
                    } label: {
                        Image(systemName: "ellipsis")
                            .font(.system(.footnote, weight: .bold))
                            .frame(width: 32, height: 32)
                    }
                    .buttonStyle(.glass)
                    .buttonBorderShape(.circle)
                    .padding(AppTheme.Spacing.sm)
                    .accessibilityLabel("Photo options")
                }
        } else {
            // The picker's label closure is Sendable, so main-actor state is read out here.
            let title = isLoadingPhoto ? "Adding Photo…" : "Add Photo"
            PhotosPicker(selection: $pickedPhoto, matching: .images) {
                Label(title, systemImage: "photo.badge.plus")
            }
            .font(.subheadline.weight(.semibold))
            .foregroundStyle(AppTheme.accent)
            .frame(minHeight: AppTheme.minTapTarget)
            .disabled(isLoadingPhoto)
        }
    }

    private func fullPhoto(_ photo: Data) -> some View {
        DiaryPhotoImage(data: photo, contentMode: .fit)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(.black)
            .overlay(alignment: .topTrailing) {
                Button("Close", systemImage: "xmark") { showFullPhoto = false }
                    .labelStyle(.iconOnly)
                    .buttonStyle(.glass)
                    .buttonBorderShape(.circle)
                    .padding()
            }
    }

    private func loadPhoto(_ item: PhotosPickerItem?) {
        guard let item else { return }
        isLoadingPhoto = true
        Task {
            if let data = try? await item.loadTransferable(type: Data.self),
               let jpeg = await DiaryPhoto.prepare(data) {
                setPhoto(jpeg)
            }
            pickedPhoto = nil
            isLoadingPhoto = false
        }
    }

    // MARK: Saving

    /// Keeps one entry per day; an entry with no text and no photo is removed.
    private func save(_ newValue: String) {
        if let note {
            guard note.text != newValue else { return }
            note.text = newValue
            note.updatedAt = .now
            removeIfEmpty(note)
        } else if !newValue.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
            modelContext.insert(DiaryEntry(date: date, text: newValue))
        }
    }

    private func setPhoto(_ photo: Data?) {
        if let note {
            note.photo = photo
            note.updatedAt = .now
            removeIfEmpty(note)
        } else if let photo {
            modelContext.insert(DiaryEntry(date: date, text: text, photo: photo))
        }
    }

    private func removeIfEmpty(_ note: DiaryEntry) {
        if note.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, note.photo == nil {
            modelContext.delete(note)
        }
    }
}

#Preview {
    Text("Home")
        .sheet(isPresented: .constant(true)) {
            DaySheet(date: .now)
        }
        .modelContainer(PreviewData.container)
        .preferredColorScheme(.dark)
}
