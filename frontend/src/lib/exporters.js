import html2pdf from "html2pdf.js";
import TurndownService from "turndown";

/**
 * Clean HTML for MS Word XML compatibility.
 * - Remove <colgroup>/<col> (TipTap inserts these for resizable tables but Word's strict XML parser rejects self-closing variants)
 * - Self-close <br> and <img> properly
 */
function cleanHtmlForWord(html) {
  if (!html) return "";
  let clean = html;
  // Strip <colgroup>...</colgroup> blocks (along with any <col> children)
  clean = clean.replace(/<colgroup[\s\S]*?<\/colgroup>/gi, "");
  // Strip stray <col> tags just in case
  clean = clean.replace(/<col\b[^>]*\/?>/gi, "");
  // Strip TipTap data attributes that confuse MS Word
  clean = clean.replace(/\s(data-[a-z-]+|colwidth|class)="[^"]*"/gi, "");
  // Self-close br
  clean = clean.replace(/<br>/gi, "<br/>");
  // Self-close hr
  clean = clean.replace(/<hr>/gi, "<hr/>");
  return clean;
}

/**
 * Clean HTML for PDF/Markdown (less strict than Word; just normalize).
 */
function cleanHtmlForGeneral(html) {
  if (!html) return "";
  let clean = html.replace(/<colgroup[\s\S]*?<\/colgroup>/gi, "");
  clean = clean.replace(/<col\b[^>]*\/?>/gi, "");
  return clean;
}

export function exportToPdf(html, filename, { letterheadBase64 } = {}) {
  const container = document.createElement("div");
  container.style.cssText =
    "padding:40px; font-family:Inter, sans-serif; font-size:12pt; line-height:1.6; color:#0f172a; background:white; width:210mm;";

  let inner = "";
  if (letterheadBase64) {
    inner += `<img src="${letterheadBase64}" style="width:100%; margin-bottom:20px;" />`;
  }
  inner += cleanHtmlForGeneral(html);
  container.innerHTML = inner;

  const opt = {
    margin: [10, 15, 15, 15],
    filename: `${filename || "document"}.pdf`,
    image: { type: "jpeg", quality: 0.95 },
    html2canvas: { scale: 2, useCORS: true },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
  };

  return html2pdf().set(opt).from(container).save();
}

export function exportToWord(html, filename, { letterheadBase64 } = {}) {
  const cleaned = cleanHtmlForWord(html);

  const header = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"/><title>${filename || "Document"}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>90</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
@page WordSection1 { size: 21.0cm 29.7cm; margin: 2.5cm 2.0cm 2.5cm 2.5cm; mso-page-orientation: portrait; }
div.WordSection1 { page: WordSection1; }
body { font-family: 'Calibri', sans-serif; font-size: 12pt; line-height: 1.5; color: #000; }
h1,h2,h3 { font-family: 'Georgia', serif; font-weight: bold; }
table { border-collapse: collapse; width: 100%; }
table td, table th { border: 1px solid #999; padding: 4pt 6pt; vertical-align: top; }
img { max-width: 100%; }
</style>
</head><body><div class="WordSection1">`;
  const footer = `</div></body></html>`;
  let body = "";
  if (letterheadBase64) {
    body += `<p style="text-align:center"><img src="${letterheadBase64}" style="max-width:100%; margin-bottom:18pt;" /></p>`;
  }
  body += cleaned;
  const fullHtml = header + body + footer;

  const blob = new Blob([fullHtml], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename || "document"}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function htmlToMarkdown(html) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
  td.keep(["table", "tr", "td", "th", "thead", "tbody"]);
  return td.turndown(cleanHtmlForGeneral(html));
}

export async function copyMarkdownToClipboard(html) {
  const md = htmlToMarkdown(html);
  try {
    await navigator.clipboard.writeText(md);
    return true;
  } catch {
    // Fallback for older browsers
    const ta = document.createElement("textarea");
    ta.value = md;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    return true;
  }
}
