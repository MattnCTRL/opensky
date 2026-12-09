import SwiftUI

@main
struct OpenSkyApp: App {
    var body: some Scene {
        WindowGroup {
            SiteView()
                .ignoresSafeArea()
        }
    }
}

/// The whole app is one web view; the site draws its own chrome and reads
/// the safe-area insets itself.
struct SiteView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> SiteViewController {
        SiteViewController()
    }

    func updateUIViewController(_ controller: SiteViewController, context: Context) {}
}
