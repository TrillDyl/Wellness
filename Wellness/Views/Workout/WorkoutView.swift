import SwiftUI
import SwiftData

struct WorkoutView: View {
    @Binding var selectedDayType: DayType?
    @Query(sort: \WorkoutSession.date, order: .reverse) private var sessions: [WorkoutSession]
    @State private var activeWorkoutType: DayType?
    @State private var showRecovery = false

    private var todayType: DayType {
        DayType.scheduledToday()
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Start Workout")
                            .font(.title2.bold())
                        Text("Today's schedule: \(todayType.icon) \(todayType.displayName)")
                            .font(.subheadline)
                            .foregroundStyle(AppTheme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal)

                    ForEach([DayType.push, .pull, .legs, .recovery], id: \.self) { type in
                        dayTypeButton(type)
                            .padding(.horizontal)
                    }
                }
                .padding(.vertical)
            }
            .background(Color.black)
            .navigationTitle("Workout")
            .navigationBarTitleDisplayMode(.inline)
            .fullScreenCover(item: $activeWorkoutType) { type in
                ActiveWorkoutView(dayType: type) {
                    activeWorkoutType = nil
                }
            }
            .fullScreenCover(isPresented: $showRecovery) {
                RecoveryView { showRecovery = false }
            }
            .onAppear {
                if let selected = selectedDayType {
                    selectedDayType = nil
                    if selected == .recovery {
                        showRecovery = true
                    } else if selected != .rest {
                        activeWorkoutType = selected
                    }
                }
            }
            .onChange(of: selectedDayType) { _, newValue in
                if let selected = newValue {
                    selectedDayType = nil
                    if selected == .recovery {
                        showRecovery = true
                    } else if selected != .rest {
                        activeWorkoutType = selected
                    }
                }
            }
        }
    }

    private func dayTypeButton(_ type: DayType) -> some View {
        let isToday = type == todayType
        let lastSession = sessions.first { $0.dayType == type.rawValue }

        return Button {
            HapticManager.impact(.medium)
            if type == .recovery {
                showRecovery = true
            } else {
                activeWorkoutType = type
            }
        } label: {
            HStack(spacing: 16) {
                Text(type.icon)
                    .font(.system(size: 32))

                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        Text(type.displayName)
                            .font(.headline)
                            .foregroundStyle(.white)
                        if isToday {
                            Text("Today")
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(.white)
                                .padding(.horizontal, 8)
                                .padding(.vertical, 2)
                                .background(AppTheme.accent)
                                .clipShape(Capsule())
                        }
                    }
                    Text(type.description)
                        .font(.subheadline)
                        .foregroundStyle(AppTheme.textSecondary)
                    if let last = lastSession {
                        Text("Last: \(last.date, format: .dateTime.weekday(.abbreviated).month(.abbreviated).day())")
                            .font(.caption)
                            .foregroundStyle(AppTheme.textTertiary)
                    }
                }

                Spacer()

                Image(systemName: "play.fill")
                    .font(.title3)
                    .foregroundStyle(isToday ? AppTheme.accent : AppTheme.textTertiary)
            }
            .padding(16)
            .background(isToday ? AppTheme.accent.opacity(0.15) : AppTheme.cardBackground)
            .overlay(
                RoundedRectangle(cornerRadius: AppTheme.cornerRadius)
                    .stroke(isToday ? AppTheme.accent.opacity(0.5) : Color.clear, lineWidth: 1.5)
            )
            .clipShape(RoundedRectangle(cornerRadius: AppTheme.cornerRadius))
        }
        .buttonStyle(.plain)
    }
}

extension DayType: Hashable {}
