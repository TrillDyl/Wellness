import SwiftUI

struct TodaySessionCard: View {
    let dayType: DayType
    let onTap: () -> Void

    var body: some View {
        Button(action: onTap) {
            HStack(spacing: 16) {
                Text(dayType.icon)
                    .font(.system(size: 40))

                VStack(alignment: .leading, spacing: 4) {
                    Text("Today's Session")
                        .font(.subheadline)
                        .foregroundStyle(.white.opacity(0.8))
                    Text(dayType.displayName)
                        .font(.title2.bold())
                        .foregroundStyle(.white)
                    Text(dayType.description)
                        .font(.subheadline)
                        .foregroundStyle(.white.opacity(0.7))
                }

                Spacer()

                Image(systemName: "chevron.right")
                    .font(.title3.weight(.semibold))
                    .foregroundStyle(.white.opacity(0.6))
            }
            .padding(20)
            .background(
                LinearGradient(
                    colors: [AppTheme.accent, AppTheme.accent.opacity(0.7)],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .clipShape(RoundedRectangle(cornerRadius: AppTheme.cornerRadius))
        }
        .buttonStyle(.plain)
    }
}
