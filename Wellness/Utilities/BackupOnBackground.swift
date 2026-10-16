import SwiftData
import SwiftUI

/// Saves a backup whenever the app leaves the foreground.
struct BackupOnBackground: ViewModifier {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.modelContext) private var modelContext

    func body(content: Content) -> some View {
        content.onChange(of: scenePhase) { _, phase in
            if phase == .background {
                BackupManager.writeBackup(context: modelContext)
            }
        }
    }
}
