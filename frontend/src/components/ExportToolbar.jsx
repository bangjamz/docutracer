import { FileText, FileDown, ClipboardCopy } from "lucide-react";
import { exportToPdf, exportToWord, copyMarkdownToClipboard } from "../lib/exporters";
import { useSettings } from "../lib/SettingsContext";
import { toast } from "sonner";

export default function ExportToolbar({ html, filename, includeLetterhead }) {
  const { settings } = useSettings();

  const lh = includeLetterhead ? settings?.letterhead_base64 : null;

  const handlePdf = async () => {
    try {
      await exportToPdf(html, filename, { letterheadBase64: lh });
      toast.success("PDF berhasil dibuat");
    } catch (e) {
      toast.error("Gagal export PDF");
    }
  };
  const handleWord = () => {
    try {
      exportToWord(html, filename, { letterheadBase64: lh });
      toast.success("Word berhasil dibuat");
    } catch {
      toast.error("Gagal export Word");
    }
  };
  const handleCopyMd = async () => {
    try {
      await copyMarkdownToClipboard(html);
      toast.success("Markdown disalin ke clipboard");
    } catch {
      toast.error("Gagal menyalin");
    }
  };

  return (
    <div className="flex items-center gap-2" data-testid="export-toolbar">
      <button
        onClick={handlePdf}
        data-testid="export-pdf-btn"
        className="btn-primary inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium"
      >
        <FileDown size={15} strokeWidth={1.7} />
        Export PDF
      </button>
      <button
        onClick={handleWord}
        data-testid="export-word-btn"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <FileText size={15} strokeWidth={1.7} />
        Export Word
      </button>
      <button
        onClick={handleCopyMd}
        data-testid="copy-md-btn"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <ClipboardCopy size={15} strokeWidth={1.7} />
        Copy as Markdown
      </button>
    </div>
  );
}
