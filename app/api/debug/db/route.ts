import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// TEMPORARY diagnostic — remove after debugging. Never prints credentials.
const KEY = "dbcheck-9f3a";

function strip(msg: string) {
  // Remove anything that looks like user:pass@host from error text.
  return msg.replace(/\/\/[^@\s]*@/g, "//***:***@").slice(0, 200);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("key") !== KEY) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const raw = process.env.DATABASE_URL;
  const out: Record<string, unknown> = {
    databaseUrlPresent: !!raw,
  };

  if (raw) {
    try {
      const u = new URL(raw);
      out.protocol = u.protocol; // expect "postgresql:" or "postgres:"
      out.host = u.hostname; // expect ...pooler.supabase.com
      out.port = u.port || "(default)";
      out.username = u.username ? "(present)" : "(missing)";
      out.password = u.password ? "(present)" : "(missing)";
    } catch (e) {
      out.parseError = strip((e as Error).message);
    }

    try {
      const postgres = (await import("postgres")).default;
      const sql = postgres(raw, { prepare: false, connect_timeout: 8 });
      const r = await sql`select 1 as ok`;
      await sql.end();
      out.connect = r[0]?.ok === 1 ? "OK" : "unexpected";
    } catch (e) {
      const err = e as Error & { code?: string };
      out.connect = "FAILED";
      out.connectCode = err.code ?? null;
      out.connectError = strip(err.message);
    }
  }

  return NextResponse.json(out);
}
