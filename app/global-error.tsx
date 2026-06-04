"use client";

// Catches errors thrown by the root layout itself. Must render its own
// <html>/<body>. Kept dependency-free with inline styles since app styling
// may not be available at this level.
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0e1730",
          color: "#fafafa",
        }}
      >
        <div style={{ textAlign: "center", padding: "0 1.5rem", maxWidth: 360 }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 600 }}>
            Something went wrong
          </h1>
          <p style={{ opacity: 0.8, fontSize: "0.9rem" }}>
            Please reload the page in a moment.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: "1rem",
              padding: "0.6rem 1.2rem",
              borderRadius: 9999,
              border: "none",
              background: "#fafafa",
              color: "#0e1730",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
