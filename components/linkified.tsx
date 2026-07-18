import * as React from "react";
import { safeExternalUrl } from "@/lib/url";

/**
 * Renders plain text with bare http(s) URLs as safe external links.
 * Trailing punctuation stays plain so "…see https://x.com." links cleanly.
 */
export function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/\S+)/g);
  return (
    <>
      {parts.map((part, i) => {
        // Odd indexes are the regex capture (a URL candidate).
        if (i % 2 === 0) return <React.Fragment key={i}>{part}</React.Fragment>;
        const core = part.replace(/[),.!?;:'"\]]+$/, "");
        const rest = part.slice(core.length);
        const href = safeExternalUrl(core);
        if (!href) return <React.Fragment key={i}>{part}</React.Fragment>;
        return (
          <React.Fragment key={i}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all underline underline-offset-2 hover:opacity-80"
            >
              {core}
            </a>
            {rest}
          </React.Fragment>
        );
      })}
    </>
  );
}
