import { siteConfig } from "@/lib/site-config";

/**
 * Minimal transactional email via Resend's REST API (no SDK dependency,
 * matching this project's lean-deps style). Read RESEND_API_KEY / EMAIL_FROM
 * straight from the environment so email works without the full getEnv()
 * validation, and degrade gracefully when the key is absent.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function fromAddress(): string {
  return process.env.EMAIL_FROM ?? `${siteConfig.name} <no-reply@openskyjourney.com>`;
}

type SendResult = { ok: boolean; error?: string };

async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    // Not configured yet — don't throw (callers must not leak this), just log.
    console.error(
      "[email] RESEND_API_KEY is not set; skipping send to",
      opts.to,
    );
    return { ok: false, error: "email-not-configured" };
  }

  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress(),
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
      }),
      // Don't let a slow provider hang the request.
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("[email] Resend send failed", res.status, await res.text());
      return { ok: false, error: `resend-${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] Resend send threw", err);
    return { ok: false, error: "send-failed" };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendPasswordResetEmail(
  to: string,
  name: string | null,
  resetUrl: string,
): Promise<SendResult> {
  const greeting = name ? `Hi ${escapeHtml(name)},` : "Hi,";
  const safeUrl = escapeHtml(resetUrl);
  const subject = `Reset your ${siteConfig.name} password`;

  const html = `<!doctype html>
<html>
  <body style="margin:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;">
    <div style="max-width:480px;margin:0 auto;padding:32px 24px;">
      <h1 style="font-size:20px;margin:0 0 16px;">${escapeHtml(siteConfig.name)}</h1>
      <p style="font-size:15px;line-height:1.5;margin:0 0 12px;">${greeting}</p>
      <p style="font-size:15px;line-height:1.5;margin:0 0 20px;">
        We got a request to reset your password. Click the button below to choose a new one. This link expires in one hour and can be used once.
      </p>
      <p style="margin:0 0 24px;">
        <a href="${safeUrl}" style="display:inline-block;background:#1a1a1a;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-size:15px;font-weight:600;">Reset password</a>
      </p>
      <p style="font-size:13px;line-height:1.5;color:#666;margin:0 0 8px;">
        If the button doesn't work, paste this link into your browser:
      </p>
      <p style="font-size:13px;line-height:1.5;color:#666;word-break:break-all;margin:0 0 24px;">${safeUrl}</p>
      <p style="font-size:13px;line-height:1.5;color:#666;margin:0;">
        If you didn't request this, you can safely ignore this email — your password won't change.
      </p>
    </div>
  </body>
</html>`;

  const text = `${name ? `Hi ${name},` : "Hi,"}

We got a request to reset your ${siteConfig.name} password. Open this link to choose a new one (expires in one hour, single use):

${resetUrl}

If you didn't request this, you can safely ignore this email — your password won't change.`;

  return sendEmail({ to, subject, html, text });
}
