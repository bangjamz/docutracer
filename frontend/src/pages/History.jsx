import { useEffect, useState, useMemo } from "react";
import { listDocuments, deleteDocument, duplicateDocument, updateDocument } from "../lib/apiClient";
import { useSettings } from "../lib/SettingsContext";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Search, Trash2, Copy, FileText, Edit3 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";
import RichEditor from "../components/RichEditor";
import ExportToolbar from "../components/ExportToolbar";
import TagInput from "../components/TagInput";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

const TYPE_LABELS = {
  undangan: "Surat Undangan",
  berita_acara: "Berita Acara",
  daftar_hadir: "Daftar Hadir",
};

const TYPE_COLORS = {
  undangan: "bg-blue-50 text-blue-700 border-blue-200",
  berita_acara: "bg-purple-50 text-purple-700 border-purple-200",
  daftar_hadir: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function History() {
  const { settings } = useSettings();
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [editingDoc, setEditingDoc] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [editTags, setEditTags] = useState([]);

  const refresh = async () => {
    try {
      const data = await listDocuments();
      setDocs(data);
    } catch {
      toast.error("Gagal memuat riwayat");
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  // Collect all unique tags from docs + settings custom_tags
  const allTags = useMemo(() => {
    const set = new Set();
    docs.forEach((d) => (d.tags || []).forEach((t) => set.add(t)));
    (settings?.custom_tags || []).forEach((t) => set.add(t));
    return Array.from(set).sort();
  }, [docs, settings]);

  const handleDelete = async (id) => {
    if (!window.confirm("Hapus dokumen ini?")) return;
    try {
      await deleteDocument(id);
      toast.success("Dokumen dihapus");
      refresh();
    } catch {
      toast.error("Gagal menghapus");
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await duplicateDocument(id);
      toast.success("Dokumen di-duplikasi");
      refresh();
    } catch {
      toast.error("Gagal duplikasi");
    }
  };

  const openEdit = (doc) => {
    setEditingDoc(doc);
    setEditContent(doc.content_html);
    setEditTags(doc.tags || []);
  };

  const saveEdit = async () => {
    if (!editingDoc) return;
    try {
      await updateDocument(editingDoc.id, { content_html: editContent, tags: editTags });
      toast.success("Perubahan disimpan");
      setEditingDoc(null);
      refresh();
    } catch {
      toast.error("Gagal menyimpan");
    }
  };

  const filtered = docs.filter((d) => {
    if (filter !== "all" && d.document_type !== filter) return false;
    if (tagFilter !== "all" && !(d.tags || []).includes(tagFilter)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.title?.toLowerCase().includes(q) ||
        d.event_name?.toLowerCase().includes(q) ||
        d.document_number?.toLowerCase().includes(q) ||
        (d.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-10" data-testid="history-page">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Riwayat Dokumen
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Semua dokumen yang pernah dibuat tersimpan di sini
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              data-testid="history-search"
              placeholder="Cari berdasarkan judul, kegiatan, nomor, atau tag..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full md:w-44" data-testid="history-filter">
              <SelectValue placeholder="Filter tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua tipe</SelectItem>
              <SelectItem value="undangan">Surat Undangan</SelectItem>
              <SelectItem value="berita_acara">Berita Acara</SelectItem>
              <SelectItem value="daftar_hadir">Daftar Hadir</SelectItem>
            </SelectContent>
          </Select>
          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="w-full md:w-44" data-testid="history-tag-filter">
              <SelectValue placeholder="Filter tag" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua tag</SelectItem>
              {allTags.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Quick tag chips */}
        {allTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-6" data-testid="quick-tags">
            <button
              onClick={() => setTagFilter("all")}
              className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                tagFilter === "all"
                  ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
              data-testid="quick-tag-all"
            >
              Semua
            </button>
            {allTags.map((t) => (
              <button
                key={t}
                onClick={() => setTagFilter(t)}
                data-testid={`quick-tag-${t}`}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  tagFilter === t
                    ? "bg-[var(--color-primary)] text-white border-[var(--color-primary)]"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-200 rounded-md bg-white">
            <FileText size={40} strokeWidth={1.2} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 text-sm">Tidak ada dokumen ditemukan</p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-md bg-white overflow-hidden">
            <table className="w-full text-sm" data-testid="history-table">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-left text-xs font-medium text-slate-600 uppercase tracking-wide">
                  <th className="px-4 py-3">Dokumen & Tag</th>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Nomor</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr
                    key={d.id}
                    className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors"
                    data-testid={`history-row-${d.id}`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{d.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{d.event_name}</div>
                      {(d.tags || []).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {(d.tags || []).map((t) => (
                            <span
                              key={t}
                              className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-100"
                              data-testid={`row-tag-${d.id}-${t}`}
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block text-[11px] px-2 py-0.5 rounded-full border ${TYPE_COLORS[d.document_type] || "bg-slate-50 text-slate-600 border-slate-200"}`}
                      >
                        {TYPE_LABELS[d.document_type] || d.document_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {d.document_number || "-"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {d.calculated_date ? format(parseISO(d.calculated_date), "dd MMM yyyy") : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => openEdit(d)}
                          data-testid={`edit-${d.id}`}
                          className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
                          title="Edit / Preview"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDuplicate(d.id)}
                          data-testid={`duplicate-${d.id}`}
                          className="p-1.5 rounded hover:bg-slate-200 text-slate-600"
                          title="Duplikasi"
                        >
                          <Copy size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(d.id)}
                          data-testid={`delete-${d.id}`}
                          className="p-1.5 rounded hover:bg-red-100 text-slate-600 hover:text-red-700"
                          title="Hapus"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog open={!!editingDoc} onOpenChange={(o) => !o && setEditingDoc(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto" data-testid="edit-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif">{editingDoc?.title}</DialogTitle>
            <DialogDescription>
              Edit konten dokumen, kelola tag, lalu simpan perubahan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
            <div className="flex-1 min-w-[300px]">
              <div className="text-xs font-medium text-slate-700 mb-1">Tag</div>
              <TagInput
                value={editTags}
                onChange={setEditTags}
                suggestions={settings?.custom_tags || []}
                testId="edit-tags"
              />
            </div>
            <div className="flex items-center gap-2 self-end">
              <ExportToolbar
                html={editContent}
                filename={(editingDoc?.title || "doc").replace(/\s+/g, "_")}
                includeLetterhead={true}
              />
              <button
                onClick={saveEdit}
                data-testid="save-edit-btn"
                className="btn-primary px-3 py-2 rounded-md text-sm font-medium"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
          {editingDoc && <RichEditor content={editContent} onChange={setEditContent} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
