import Foundation

/// Where the app points. The callback scheme must match the URL type in
/// project.yml and APP_CALLBACK_SCHEME in the site's lib/site-config.ts.
enum Site {
    static let base = URL(string: "https://openskyjourney.com")!
    static let home = base.appendingPathComponent("feed")
    static let callbackScheme = "opensky"

    /// Opened in the system browser to sign in with Google.
    static let signInStart = base.appendingPathComponent("app-auth/start")

    /// Loaded in the web view to turn a handoff code into a session.
    static func sessionExchange(code: String) -> URL {
        var parts = URLComponents(
            url: base.appendingPathComponent("app-auth/session"),
            resolvingAgainstBaseURL: false
        )!
        parts.queryItems = [URLQueryItem(name: "code", value: code)]
        return parts.url!
    }

    /// True for pages that belong inside the app.
    static func owns(_ url: URL) -> Bool {
        guard let host = url.host?.lowercased() else { return false }
        return host == "openskyjourney.com" || host == "www.openskyjourney.com"
    }

    /// Google blocks its sign-in pages inside embedded web views, so these
    /// are sent to the system browser instead.
    static func isGoogleSignIn(_ url: URL) -> Bool {
        url.host?.lowercased() == "accounts.google.com"
    }
}
