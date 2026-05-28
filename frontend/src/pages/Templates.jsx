import { useEffect, useState } from "react";
import { listTemplates, deleteTemplate } from "../lib/apiClient";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Trash2, Layers, Eye } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "../components/ui/dialog";

const TYPE_LABELS = {
  undangan: "Surat Undangan",
  berita_acara: "Berita Acara",
  daftar_hadir: "Daftar Hadir",
};

export default function Templates() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [preview, setPreview] = useState(null);

  const refresh = async () => {
    try {
      const data = await listTemplates();
      setItems(data);
    } catch {
      toast.error("Gagal memuat template");
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Hapus template ini?")) return;
    try {
      await deleteTemplate(id);
      toast.success("Template dihapus");
      refresh();
    } catch {
      toast.error("Gagal menghapus");
    }
  };

  const filtered = items.filter((t) => {
    if (filter !== "all" && t.document_type !== filter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        t.name?.toLowerCase().includes(q) ||
        t.event_category?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 md:p-10" data-testid="templates-page">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
            Template Library
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kumpulan template dokumen yang dapat dipakai ulang
          </p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <Input
            data-testid="template-search"
            placeholder="Cari template..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1"
          />
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-full md:w-48" data-testid="template-filter">
              <SelectValue placeholder="Filter tipe" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua tipe</SelectItem>
              <SelectItem value="undangan">Surat Undangan</SelectItem>
              <SelectItem value="berita_acara">Berita Acara</SelectItem>
              <SelectItem value="daftar_hadir">Daftar Hadir</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-200 rounded-md bg-white">
            <Layers size={40} strokeWidth={1.2} className="mx-auto text-slate-300 mb-3" />
            <p className="text-slate-500 text-sm">
              Belum ada template. Buat dokumen di Workspace, lalu simpan sebagai template.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((t) => (
              <div
                key={t.id}
                data-testid={`template-card-${t.id}`}
                className="border border-slate-200 rounded-md bg-white p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <Badge variant="outline" className="text-[10px]">
                    {TYPE_LABELS[t.document_type]}
                  </Badge>
                  <Badge className="text-[10px] bg-amber-100 text-amber-800 hover:bg-amber-100">
                    {t.event_category}
                  </Badge>
                </div>
                <h3 className="font-serif font-bold text-slate-900 mb-1 line-clamp-1">{t.name}</h3>
                <p className="text-xs text-slate-500 mb-3 line-clamp-2 min-h-[32px]">
                  {t.description || "Tidak ada deskripsi"}
                </p>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{t.created_at ? format(parseISO(t.created_at), "dd MMM yyyy") : ""}</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setPreview(t)}
                      data-testid={`preview-${t.id}`}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                    >
                      <Eye size={13} />
                    </button>
                    <button
                      onClick={() => handleDelete(t.id)}
                      data-testid={`delete-template-${t.id}`}
                      className="p-1.5 rounded hover:bg-red-100 text-slate-600 hover:text-red-700"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!preview} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif">{preview?.name}</DialogTitle>
            <DialogDescription>Preview konten template</DialogDescription>
          </DialogHeader>
          <div
            className="prose prose-slate max-w-none p-6 border border-slate-200 rounded bg-white"
            dangerouslySetInnerHTML={{ __html: preview?.content_html || "" }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
