/**
 * The explanation is stored as plain text inside `ground_truth_answer`.
 * The rich-text editor uses a deliberately tiny Markdown subset:
 *   **bold**, *italic*, and newlines.
 * Text that does not survive text -> HTML -> text unchanged is edited in plain mode,
 * so opening a question can never alter its content.
 */

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function markdownToHtml(md: string): string {
  let h = escapeHtml(md);
  h = h.replace(/\*\*\*(?=\S)([^*\n]+?)(?<=\S)\*\*\*/g, "<strong><em>$1</em></strong>");
  h = h.replace(/\*\*(?=\S)([\s\S]+?)(?<=\S)\*\*/g, "<strong>$1</strong>");
  h = h.replace(/\*(?=\S)([^*\n]+?)(?<=\S)\*/g, "<em>$1</em>");
  h = h.replace(/\n/g, "<br>");
  // Trailing <br> placeholder so a final empty line is visible/caret-able.
  if (md.endsWith("\n")) h += "<br>";
  return h;
}

function wrap(inner: string, mark: string): string {
  if (inner.trim() === "") return inner;
  const lead = /^\s*/.exec(inner)![0];
  const trail = /\s*$/.exec(inner)![0];
  const core = inner.slice(lead.length, inner.length - trail.length);
  return lead + mark + core + mark + trail;
}

function serialize(node: Node): string {
  let s = "";
  node.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      s += child.nodeValue ?? "";
      return;
    }
    if (!(child instanceof HTMLElement)) return;
    const tag = child.tagName;
    if (tag === "BR") {
      s += "\n";
      return;
    }
    if (tag === "DIV" || tag === "P") {
      if (s !== "" && !s.endsWith("\n")) s += "\n";
      s += serialize(child);
      return;
    }
    let inner = serialize(child);
    const fw = child.style.fontWeight;
    const bold = tag === "B" || tag === "STRONG" || fw === "bold" || Number(fw) >= 600;
    const italic = tag === "I" || tag === "EM" || child.style.fontStyle === "italic";
    if (italic) inner = wrap(inner, "*");
    if (bold) inner = wrap(inner, "**");
    s += inner;
  });
  return s;
}

export function htmlToMarkdown(root: HTMLElement): string {
  let s = serialize(root);
  // The last <br> at root level is a caret placeholder, not a newline.
  if (root.lastChild?.nodeName === "BR" && s.endsWith("\n")) s = s.slice(0, -1);
  return s;
}

export function roundTrips(md: string): boolean {
  try {
    const el = document.createElement("div");
    el.innerHTML = markdownToHtml(md);
    return htmlToMarkdown(el) === md;
  } catch {
    return false;
  }
}
