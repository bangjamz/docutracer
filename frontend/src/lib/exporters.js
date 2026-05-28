import html2pdf from "html2pdf.js";
import TurndownService from "turndown";

export function exportToPdf(html, filename, { letterheadBase64 } = {}) {
  const container = document.createElement("div");
  container.style.cssText =
    "padding:40px; font-family:Inter, sans-serif; font-size:12pt; line-height:1.6; color:#0f172a; background:white; width:210mm;";

  let inner = "";
  if (letterheadBase64) {
    inner += `<img src="${letterheadBase64}" style="width:100%; margin-bottom:20px;" />`;
  }
  inner += html;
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
table td, table th { border: 1px solid #999; padding: 4pt 6pt; }
img { max-width: 100%; }
</style>
</head><body><div class="WordSection1">`;
  const footer = `</div></body></html>`;
  let body = "";
  if (letterheadBase64) {
    body += `<p style="text-align:center"><img src="${letterheadBase64}" style="max-width:100%; margin-bottom:18pt;" /></p>`;
  }
  body += html;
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

export function exportToMarkdown(html, filename) {
  const td = new TurndownService({ headingStyle: "atx", bulletListMarker: "-" });
  td.keep(["table", "tr", "td", "th", "thead", "tbody"]);
  const md = td.turndown(html);

  const blob = new Blob([md], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename || "document"}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
