import sanitizeHtml from "sanitize-html";

// Generous enough for retro flair (colors, marquees, images, gifs) but
// strips scripts/iframes/event handlers so a guest can't be attacked.
const OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1", "h2", "h3", "h4", "p", "span", "div", "b", "i", "u", "s",
    "em", "strong", "a", "ul", "ol", "li", "br", "hr", "img", "blockquote",
    "marquee", "center", "font", "small", "sub", "sup", "code", "pre",
    "table", "tr", "td", "th", "tbody", "thead",
  ],
  allowedAttributes: {
    "*": ["style", "class", "align", "color", "width", "height"],
    a: ["href", "target", "rel"],
    img: ["src", "alt", "width", "height"],
    font: ["color", "size", "face"],
    marquee: ["direction", "scrollamount", "behavior"],
  },
  allowedSchemes: ["https", "mailto"],
  allowedSchemesByTag: { img: ["https", "data"] },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      target: "_blank",
      rel: "noopener noreferrer",
    }),
  },
};

export function HtmlBlock({ html }: { html: string }) {
  if (!html.trim()) return null;
  const clean = sanitizeHtml(html, OPTIONS);
  return (
    <div
      className="prose prose-invert max-w-none text-sm break-words"
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}
