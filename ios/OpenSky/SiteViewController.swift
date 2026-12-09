import AuthenticationServices
import UIKit
import WebKit

final class SiteViewController: UIViewController {
    private var webView: WKWebView!
    private let refresh = UIRefreshControl()
    private var signInSession: ASWebAuthenticationSession?
    private var failureView: UIView?

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "LaunchBackground")

        let config = WKWebViewConfiguration()
        // The feed plays video inline and starts it muted on its own.
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.applicationNameForUserAgent = "OpenSkyApp/1.0"

        webView = WKWebView(frame: view.bounds, configuration: config)
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.isOpaque = false
        webView.backgroundColor = .clear
        // The page lays itself out against the safe-area insets
        // (viewport-fit=cover), so the scroll view must not add its own.
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.backgroundColor = .clear

        refresh.addTarget(self, action: #selector(reload), for: .valueChanged)
        webView.scrollView.refreshControl = refresh
        // Sit below the status bar and the site's header rather than under them.
        refresh.bounds = refresh.bounds.offsetBy(dx: 0, dy: -110)

        view.addSubview(webView)
        webView.load(URLRequest(url: Site.home))
    }

    @objc private func reload() {
        if webView.url == nil {
            webView.load(URLRequest(url: Site.home))
        } else {
            webView.reload()
        }
    }

    // MARK: Google sign-in

    /// Runs Google sign-in in the system browser. The site ends that flow by
    /// redirecting to the app's URL scheme with a single-use code, which the
    /// web view then exchanges for its own session.
    private func signInWithGoogle() {
        guard signInSession == nil else { return }
        let session = ASWebAuthenticationSession(
            url: Site.signInStart,
            callbackURLScheme: Site.callbackScheme
        ) { [weak self] callback, _ in
            guard let self else { return }
            self.signInSession = nil
            guard
                let callback,
                let code = URLComponents(url: callback, resolvingAgainstBaseURL: false)?
                    .queryItems?.first(where: { $0.name == "code" })?.value,
                !code.isEmpty
            else { return }
            self.webView.load(URLRequest(url: Site.sessionExchange(code: code)))
        }
        session.presentationContextProvider = self
        // Share Safari's cookies so an existing Google login is offered.
        session.prefersEphemeralWebBrowserSession = false
        signInSession = session
        session.start()
    }

    // MARK: Load failures

    private func showFailure() {
        guard failureView == nil else { return }
        let label = UILabel()
        label.text = "Can't reach OpenSky right now."
        label.textColor = .secondaryLabel
        label.font = .preferredFont(forTextStyle: .body)
        label.textAlignment = .center
        label.numberOfLines = 0

        var buttonConfig = UIButton.Configuration.filled()
        buttonConfig.title = "Try again"
        buttonConfig.cornerStyle = .capsule
        let button = UIButton(configuration: buttonConfig, primaryAction: UIAction { [weak self] _ in
            self?.hideFailure()
            self?.reload()
        })

        let stack = UIStackView(arrangedSubviews: [label, button])
        stack.axis = .vertical
        stack.spacing = 16
        stack.alignment = .center
        stack.translatesAutoresizingMaskIntoConstraints = false

        let cover = UIView(frame: view.bounds)
        cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        cover.backgroundColor = UIColor(named: "LaunchBackground")
        cover.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerXAnchor.constraint(equalTo: cover.centerXAnchor),
            stack.centerYAnchor.constraint(equalTo: cover.centerYAnchor),
            stack.leadingAnchor.constraint(greaterThanOrEqualTo: cover.leadingAnchor, constant: 32),
        ])
        view.addSubview(cover)
        failureView = cover
    }

    private func hideFailure() {
        failureView?.removeFromSuperview()
        failureView = nil
    }
}

// MARK: - Navigation

extension SiteViewController: WKNavigationDelegate {
    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = action.request.url else {
            decisionHandler(.allow)
            return
        }

        // mailto:, tel: and the like belong to the system.
        if let scheme = url.scheme?.lowercased(), scheme != "http", scheme != "https" {
            if scheme != "about", scheme != "blob", scheme != "data" {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
            return
        }

        let isMainFrame = action.targetFrame?.isMainFrame ?? true
        guard isMainFrame else {
            decisionHandler(.allow)
            return
        }

        if Site.isGoogleSignIn(url) {
            decisionHandler(.cancel)
            signInWithGoogle()
            return
        }

        // A tapped link that leaves the site opens in the browser.
        if action.navigationType == .linkActivated, !Site.owns(url) {
            UIApplication.shared.open(url)
            decisionHandler(.cancel)
            return
        }

        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        refresh.endRefreshing()
        hideFailure()
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        refresh.endRefreshing()
    }

    func webView(
        _ webView: WKWebView,
        didFailProvisionalNavigation navigation: WKNavigation!,
        withError error: Error
    ) {
        refresh.endRefreshing()
        let code = (error as NSError).code
        // Cancelled loads are ones this controller stopped on purpose.
        if code == NSURLErrorCancelled || code == 102 { return }
        showFailure()
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        reload()
    }
}

// MARK: - New windows

extension SiteViewController: WKUIDelegate {
    /// Links that ask for a new window: site pages load in place, everything
    /// else goes to the browser.
    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for action: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        guard let url = action.request.url else { return nil }
        if Site.owns(url) {
            webView.load(action.request)
        } else {
            UIApplication.shared.open(url)
        }
        return nil
    }
}

// MARK: - Sign-in presentation

extension SiteViewController: ASWebAuthenticationPresentationContextProviding {
    func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        view.window ?? ASPresentationAnchor()
    }
}
