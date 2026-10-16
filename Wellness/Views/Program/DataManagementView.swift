import SwiftUI
import SwiftData
import UniformTypeIdentifiers

struct DataManagementView: View {
    @Environment(\.modelContext) private var modelContext

    @State private var showExportShare = false
    @State private var showImportPicker = false
    @State private var showResetAlert = false
    @State private var exportURL: URL?
    @State private var importMessage: String?
    @State private var showImportResult = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Data Management")
                .font(.headline)

            GlassEffectContainer {
                VStack(spacing: AppTheme.Spacing.sm) {
                    Button(action: exportData) {
                        Label("Export Data", systemImage: "square.and.arrow.up")
                            .frame(maxWidth: .infinity, minHeight: AppTheme.minTapTarget)
                    }
                    .buttonStyle(.glassProminent)
                    .tint(AppTheme.success)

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
        }
        .cardStyle()
        .sheet(isPresented: $showExportShare) {
            if let url = exportURL {
                ShareSheet(items: [url])
            }
        }
        .fileImporter(isPresented: $showImportPicker, allowedContentTypes: [.json]) { result in
            handleImport(result)
        }
        .alert("Reset All Data?", isPresented: $showResetAlert) {
            Button("Cancel", role: .cancel) {}
            Button("Reset", role: .destructive) {
                try? DataExportManager.resetAllData(context: modelContext)
                HapticManager.notification(.warning)
            }
        } message: {
            Text("This will permanently delete all workouts, wellness entries, and checklist data. This cannot be undone.")
        }
        .alert("Import Complete", isPresented: $showImportResult) {
            Button("OK") {}
        } message: {
            Text(importMessage ?? "")
        }
    }

    private func exportData() {
        do {
            let data = try DataExportManager.exportData(context: modelContext)
            let formatter = DateFormatter()
            formatter.dateFormat = "yyyy-MM-dd"
            let filename = "ppl-wellness-\(formatter.string(from: Date())).json"

            let tempURL = FileManager.default.temporaryDirectory.appendingPathComponent(filename)
            try data.write(to: tempURL)
            exportURL = tempURL
            showExportShare = true
        } catch {
            importMessage = "Export failed: \(error.localizedDescription)"
            showImportResult = true
        }
    }

    private func handleImport(_ result: Result<URL, Error>) {
        switch result {
        case .success(let url):
            guard url.startAccessingSecurityScopedResource() else { return }
            defer { url.stopAccessingSecurityScopedResource() }
            do {
                let data = try Data(contentsOf: url)
                let counts = try DataExportManager.importData(data, context: modelContext)
                importMessage = "Imported \(counts.sessions) workouts and \(counts.wellness) wellness entries."
                showImportResult = true
                HapticManager.notification(.success)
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

struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]

    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }

    func updateUIViewController(_ uiViewController: UIActivityViewController, context: Context) {}
}
