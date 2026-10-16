import SwiftUI
import SwiftData
import UniformTypeIdentifiers

struct DataManagementView: View {
    @Environment(\.modelContext) private var modelContext

    @State private var showImportPicker = false
    @State private var showResetAlert = false
    @State private var importMessage: String?
    @State private var showImportResult = false
    @State private var resets = 0
    @State private var imports = 0

    private var exportFile: ExportFile? {
        (try? DataExportManager.snapshot(context: modelContext)).map(ExportFile.init)
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Data Management")
                .font(.headline)

            GlassEffectContainer {
                VStack(spacing: AppTheme.Spacing.sm) {
                    if let exportFile {
                        ShareLink(item: exportFile, preview: SharePreview(exportFile.filename, image: Image(systemName: "doc.text"))) {
                            Label("Export Data", systemImage: "square.and.arrow.up")
                                .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                        }
                        .buttonStyle(.glassProminent)
                        .tint(AppTheme.success)
                    }

                    Button {
                        showImportPicker = true
                    } label: {
                        Label("Import Data", systemImage: "square.and.arrow.down")
                            .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                    }
                    .buttonStyle(.glass)

                    Button(role: .destructive) {
                        showResetAlert = true
                    } label: {
                        Label("Reset All Data", systemImage: "trash")
                            .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                    }
                    .buttonStyle(.glass)
                    .tint(AppTheme.accent)
                }
                .font(.system(.subheadline, weight: .semibold))
            }

            Label("A backup is saved every day in Files › On My iPhone › Wellness › Backups (last \(BackupManager.keepCount) kept).", systemImage: "externaldrive.badge.checkmark")
                .font(.caption)
                .foregroundStyle(AppTheme.textSecondary)
        }
        .cardStyle()
        .sensoryFeedback(.warning, trigger: resets)
        .sensoryFeedback(.success, trigger: imports)
        .fileImporter(isPresented: $showImportPicker, allowedContentTypes: [.json]) { result in
            handleImport(result)
        }
        .alert("Reset All Data?", isPresented: $showResetAlert) {
            Button("Cancel", role: .cancel) {}
            Button("Reset", role: .destructive) {
                try? DataExportManager.resetAllData(context: modelContext)
                resets += 1
            }
        } message: {
            Text("This will permanently delete all workouts, weigh-ins, and checklist data. Export first if you might want it back.")
        }
        .alert("Import Complete", isPresented: $showImportResult) {
            Button("OK") {}
        } message: {
            Text(importMessage ?? "")
        }
    }

    private func handleImport(_ result: Result<URL, Error>) {
        switch result {
        case .success(let url):
            guard url.startAccessingSecurityScopedResource() else { return }
            defer { url.stopAccessingSecurityScopedResource() }
            do {
                let data = try Data(contentsOf: url)
                importMessage = try DataExportManager.importData(data, context: modelContext).summary
                showImportResult = true
                imports += 1
            } catch {
                importMessage = "Import failed: \(error.localizedDescription)"
                showImportResult = true
            }
        case .failure(let error):
            importMessage = "Could not open file: \(error.localizedDescription)"
            showImportResult = true
        }
    }
}
