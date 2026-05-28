import { FileText, FileDown, FileCode } from "lucide-react";
import { exportToPdf, exportToWord, exportToMarkdown } from "../lib/exporters";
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
  const handleMd = () => {
    try {
      exportToMarkdown(html, filename);
      toast.success("Markdown berhasil dibuat");
    } catch {
      toast.error("Gagal export Markdown");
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
        onClick={handleMd}
        data-testid="export-md-btn"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
      >
        <FileCode size={15} strokeWidth={1.7} />
        Markdown
      </button>
    </div>
  );
}
