import { useEffect, useState, useRef, useMemo } from "react";
import { useSettings } from "../lib/SettingsContext";
import {
  calculateDates,
  generateStakeholders,
  generateDraft,
  createDocument,
  getNextNumber,
  listTemplates,
  createTemplate,
} from "../lib/apiClient";
import { Calendar as CalendarIcon, Sparkles, Plus, Save, Wand2, Layers, Loader2 } from "lucide-react";
import { Calendar } from "../components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../components/ui/tabs";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Badge } from "../components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "../components/ui/dialog";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import RichEditor from "../components/RichEditor";
import ExportToolbar from "../components/ExportToolbar";
import { Switch } from "../components/ui/switch";

const DOC_TYPES = [
  { key: "undangan", label: "Surat Undangan" },
  { key: "berita_acara", label: "Berita Acara" },
  { key: "daftar_hadir", label: "Daftar Hadir" },
];

export default function Workspace() {
  const { settings } = useSettings();
  const [eventName, setEventName] = useState("");
  const [finalDate, setFinalDate] = useState(null);
  const [stakeholders, setStakeholders] = useState([]);
  const [stakeholderInput, setStakeholderInput] = useState("");
  const [dates, setDates] = useState(null);
  const [activeTab, setActiveTab] = useState("undangan");
  const [contents, setContents] = useState({ undangan: "", berita_acara: "", daftar_hadir: "" });
  const [numbers, setNumbers] = useState({ undangan: "", berita_acara: "", daftar_hadir: "" });
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [loadingStake, setLoadingStake] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [batchLoading, setBatchLoading] = useState(false);
  const [includeLetterhead, setIncludeLetterhead] = useState(true);
  const [templateDialog, setTemplateDialog] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [tplName, setTplName] = useState("");
  const [tplCategory, setTplCategory] = useState("general");

  // Calculate dates when finalDate changes
  useEffect(() => {
    if (!finalDate) {
      setDates(null);
      return;
    }
    const iso = format(finalDate, "yyyy-MM-dd");
    calculateDates(iso).then(setDates).catch(() => {});
  }, [finalDate]);

  // Load templates when dialog opens
  useEffect(() => {
    if (templateDialog) {
      listTemplates({ document_type: activeTab })
        .then(setTemplates)
        .catch(() => setTemplates([]));
    }
  }, [templateDialog, activeTab]);

  const calculatedDateFor = (type) => {
    if (!dates) return null;
    if (type === "undangan") return dates.undangan_date;
    return dates.berita_acara_date;
  };

  const addStakeholder = () => {
    const v = stakeholderInput.trim();
    if (!v) return;
    setStakeholders((prev) => [...prev, v]);
    setStakeholderInput("");
  };

  const removeStakeholder = (i) => {
    setStakeholders((prev) => prev.filter((_, idx) => idx !== i));
  };

  const handleAIStakeholders = async () => {
    if (!eventName) {
      toast.error("Isi nama kegiatan terlebih dahulu");
      return;
    }
    setLoadingStake(true);
    try {
      const res = await generateStakeholders({
        event_name: eventName,
        faculty: settings?.faculty_name || "",
        study_program: settings?.study_program || "",
        campus: settings?.campus_name || "",
        governance_level: settings?.governance_level || "Program Studi",
        count: 10,
      });
      setStakeholders(res.stakeholders || []);
      toast.success(
        res.fallback ? "Daftar default dimuat (AI gagal)" : "Stakeholder berhasil di-generate"
      );
    } catch (e) {
      toast.error("Gagal generate stakeholders");
    } finally {
      setLoadingStake(false);
    }
  };

  const generateForType = async (type) => {
    if (!eventName || !finalDate || !dates) {
      toast.error("Lengkapi nama kegiatan dan tanggal final terlebih dahulu");
      return null;
    }
    setLoadingDraft(true);
    try {
      const res = await generateDraft({
        event_name: eventName,
        document_type: type,
        final_date: dates.final_date,
        calculated_date: calculatedDateFor(type),
        stakeholders,
        settings: settings || {},
      });
      setContents((prev) => ({ ...prev, [type]: res.content_html }));

      // Generate number
      try {
        const num = await getNextNumber(type);
        setNumbers((prev) => ({ ...prev, [type]: num.number }));
      } catch {}

      toast.success(
        res.fallback ? "Template default dimuat" : `Draf ${labelFor(type)} berhasil dibuat`
      );
      return res.content_html;
    } catch (e) {
      toast.error("Gagal generate draft");
      return null;
    } finally {
      setLoadingDraft(false);
    }
  };

  const handleBatchGenerate = async () => {
    if (!eventName || !finalDate || !dates) {
      toast.error("Lengkapi nama kegiatan dan tanggal terlebih dahulu");
      return;
    }
    setBatchLoading(true);
    try {
      const batchId = `batch-${Date.now()}`;
      for (const t of DOC_TYPES) {
        const content = await generateForType(t.key);
        if (content) {
          await createDocument({
            title: `${eventName} - ${t.label}`,
            event_name: eventName,
            document_type: t.key,
            final_date: dates.final_date,
            calculated_date: calculatedDateFor(t.key),
            document_number: numbers[t.key] || "",
            content_html: content,
            stakeholders,
            settings_snapshot: settings || {},
            batch_id: batchId,
          });
        }
      }
      toast.success("3 dokumen berhasil di-generate & disimpan");
      setBatchOpen(false);
    } catch (e) {
      toast.error("Gagal batch generate");
    } finally {
      setBatchLoading(false);
    }
  };

  const handleSaveCurrent = async () => {
    const html = contents[activeTab];
    if (!html) {
      toast.error("Buat draf dulu sebelum menyimpan");
      return;
    }
    try {
      await createDocument({
        title: `${eventName || "Dokumen"} - ${labelFor(activeTab)}`,
        event_name: eventName,
        document_type: activeTab,
        final_date: dates?.final_date || format(new Date(), "yyyy-MM-dd"),
        calculated_date: calculatedDateFor(activeTab) || format(new Date(), "yyyy-MM-dd"),
        document_number: numbers[activeTab] || "",
        content_html: html,
        stakeholders,
        settings_snapshot: settings || {},
      });
      toast.success("Dokumen disimpan ke riwayat");
    } catch {
      toast.error("Gagal menyimpan dokumen");
    }
  };

  const handleSaveTemplate = async () => {
    if (!tplName || !contents[activeTab]) {
      toast.error("Nama template dan konten harus diisi");
      return;
    }
    try {
      await createTemplate({
        name: tplName,
        description: `Template untuk ${labelFor(activeTab)}`,
        document_type: activeTab,
        content_html: contents[activeTab],
        event_category: tplCategory,
      });
      toast.success("Template tersimpan");
      setTplName("");
      setTemplateDialog(false);
    } catch {
      toast.error("Gagal menyimpan template");
    }
  };

  const applyTemplate = (tpl) => {
    setContents((prev) => ({ ...prev, [activeTab]: tpl.content_html }));
    setTemplateDialog(false);
    toast.success(`Template "${tpl.name}" dimuat`);
  };

  const labelFor = (k) => DOC_TYPES.find((d) => d.key === k)?.label || k;

  const displayDate = (iso) => {
    if (!iso) return "-";
    try {
      return format(parseISO(iso), "dd MMM yyyy");
    } catch {
      return iso;
    }
  };

  const docFilename = useMemo(() => {
    const base = (eventName || "dokumen").replace(/\s+/g, "_").toLowerCase();
    return `${base}_${activeTab}`;
  }, [eventName, activeTab]);

  return (
    <div className="flex flex-1 h-full overflow-hidden" data-testid="workspace-page">
      {/* Left form panel */}
      <div className="w-full md:w-[420px] lg:w-[440px] border-r border-slate-200 bg-white overflow-y-auto flex-shrink-0">
        <div className="p-6 border-b border-slate-100">
          <h1 className="font-serif text-xl font-bold text-slate-900 tracking-tight">
            Workspace
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Buat dokumen backdate dengan kalkulasi tanggal otomatis
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Event name */}
          <div className="space-y-1.5">
            <Label htmlFor="event-name" className="text-xs font-medium text-slate-700">
              Nama Kegiatan / Dokumen
            </Label>
            <Input
              id="event-name"
              data-testid="event-name-input"
              placeholder="Contoh: Audit Mutu Internal 2025"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
            />
          </div>

          {/* Final date */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-700">Tanggal Final Kegiatan</Label>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  data-testid="final-date-btn"
                  className="w-full inline-flex items-center justify-start gap-2 border border-slate-200 rounded-md px-3 py-2 text-sm bg-white hover:bg-slate-50 transition-colors"
                >
                  <CalendarIcon size={15} strokeWidth={1.6} className="text-slate-500" />
                  {finalDate ? format(finalDate, "dd MMMM yyyy") : <span className="text-slate-400">Pilih tanggal</span>}
                </button>
              </PopoverTrigger>
              <PopoverContent className="p-0 w-auto" align="start">
                <Calendar mode="single" selected={finalDate} onSelect={setFinalDate} initialFocus />
              </PopoverContent>
            </Popover>
          </div>

          {/* Date timeline */}
          {dates && (
            <div
              className="rounded-md border border-slate-200 bg-slate-50/60 p-3 space-y-2 text-xs"
              data-testid="date-timeline"
            >
              <div className="font-medium text-slate-700 mb-1">Linimasa Otomatis (skip weekend):</div>
              <div className="flex justify-between">
                <span className="text-slate-600">Surat Undangan (H-7 BA)</span>
                <span className="font-medium text-[var(--color-primary)]" data-testid="date-undangan">
                  {displayDate(dates.undangan_date)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Berita Acara (H-3)</span>
                <span className="font-medium text-[var(--color-primary)]" data-testid="date-berita-acara">
                  {displayDate(dates.berita_acara_date)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Daftar Hadir</span>
                <span className="font-medium text-[var(--color-primary)]" data-testid="date-daftar-hadir">
                  {displayDate(dates.daftar_hadir_date)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200">
                <span className="text-slate-600">Tanggal Final</span>
                <span className="font-semibold text-slate-900">{displayDate(dates.final_date)}</span>
              </div>
            </div>
          )}

          {/* Stakeholders */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-medium text-slate-700">Pemangku Kepentingan</Label>
              <button
                onClick={handleAIStakeholders}
                disabled={loadingStake}
                data-testid="ai-stakeholders-btn"
                className="btn-accent inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium disabled:opacity-60"
              >
                {loadingStake ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                AI Generate
              </button>
            </div>
            <div className="flex gap-1.5">
              <Input
                data-testid="stakeholder-input"
                placeholder="Tambah manual..."
                value={stakeholderInput}
                onChange={(e) => setStakeholderInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addStakeholder()}
              />
              <button
                onClick={addStakeholder}
                data-testid="add-stakeholder-btn"
                className="px-2 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50"
              >
                <Plus size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2" data-testid="stakeholders-list">
              {stakeholders.map((s, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="cursor-pointer hover:bg-red-100 hover:text-red-700 text-xs font-normal py-1"
                  onClick={() => removeStakeholder(i)}
                  data-testid={`stakeholder-chip-${i}`}
                >
                  {s} ✕
                </Badge>
              ))}
              {stakeholders.length === 0 && (
                <span className="text-xs text-slate-400 italic">Belum ada stakeholder</span>
              )}
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <button
              onClick={() => generateForType(activeTab)}
              disabled={loadingDraft}
              data-testid="generate-current-btn"
              className="btn-primary w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-sm font-medium disabled:opacity-60"
            >
              {loadingDraft ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
              Generate {labelFor(activeTab)}
            </button>
            <button
              onClick={() => setBatchOpen(true)}
              data-testid="batch-generate-btn"
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Layers size={15} />
              Batch Generate (3 Dokumen)
            </button>
          </div>

          {/* Letterhead toggle */}
          {settings?.letterhead_base64 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <Label className="text-xs text-slate-600">Sertakan Kop Surat saat Export</Label>
              <Switch
                checked={includeLetterhead}
                onCheckedChange={setIncludeLetterhead}
                data-testid="letterhead-toggle"
              />
            </div>
          )}
        </div>
      </div>

      {/* Right document canvas */}
      <div className="flex-1 overflow-y-auto bg-slate-50/40">
        <div className="px-6 md:px-10 py-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
            <div>
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="bg-transparent border-b border-slate-200 rounded-none w-full justify-start gap-2 p-0 h-auto">
                  {DOC_TYPES.map((t) => (
                    <TabsTrigger
                      key={t.key}
                      value={t.key}
                      data-testid={`tab-${t.key}`}
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-[var(--color-primary)] data-[state=active]:text-[var(--color-primary)] data-[state=active]:shadow-none px-4 py-2.5 text-sm font-medium bg-transparent"
                    >
                      {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              {numbers[activeTab] && (
                <p className="text-xs text-slate-500 mt-2">
                  Nomor: <span className="font-mono text-slate-700">{numbers[activeTab]}</span> · Tanggal:{" "}
                  <span className="text-slate-700">{displayDate(calculatedDateFor(activeTab))}</span>
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setTemplateDialog(true)}
                data-testid="open-templates-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Layers size={15} strokeWidth={1.7} />
                Template
              </button>
              <button
                onClick={handleSaveCurrent}
                data-testid="save-document-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              >
                <Save size={15} strokeWidth={1.7} />
                Simpan
              </button>
              <ExportToolbar
                html={contents[activeTab]}
                filename={docFilename}
                includeLetterhead={includeLetterhead}
              />
            </div>
          </div>

          {/* Document Canvas with Editor */}
          <div className="max-w-[210mm] mx-auto">
            {contents[activeTab] ? (
              <div className="document-canvas">
                <RichEditor
                  content={contents[activeTab]}
                  onChange={(html) =>
                    setContents((prev) => ({ ...prev, [activeTab]: html }))
                  }
                />
              </div>
            ) : (
              <EmptyDocState onGenerate={() => generateForType(activeTab)} loading={loadingDraft} />
            )}
          </div>
        </div>
      </div>

      {/* Batch dialog */}
      <Dialog open={batchOpen} onOpenChange={setBatchOpen}>
        <DialogContent data-testid="batch-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif">Batch Generate Documents</DialogTitle>
            <DialogDescription>Membuat 3 dokumen sekaligus dengan tanggal yang dikalkulasi otomatis.</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-slate-600">
            Membuat 3 dokumen sekaligus (Surat Undangan, Berita Acara, Daftar Hadir) dengan tanggal yang sudah dikalkulasi otomatis dan menyimpannya ke riwayat.
          </p>
          {dates && (
            <ul className="text-sm text-slate-700 space-y-1 bg-slate-50 p-3 rounded-md">
              <li>· Undangan: <strong>{displayDate(dates.undangan_date)}</strong></li>
              <li>· Berita Acara: <strong>{displayDate(dates.berita_acara_date)}</strong></li>
              <li>· Daftar Hadir: <strong>{displayDate(dates.daftar_hadir_date)}</strong></li>
            </ul>
          )}
          <DialogFooter>
            <button
              className="px-3 py-2 rounded-md border border-slate-200 text-sm"
              onClick={() => setBatchOpen(false)}
            >
              Batal
            </button>
            <button
              onClick={handleBatchGenerate}
              disabled={batchLoading}
              data-testid="batch-confirm-btn"
              className="btn-primary px-3 py-2 rounded-md text-sm inline-flex items-center gap-1.5"
            >
              {batchLoading ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
              Generate Sekarang
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Template Library Dialog */}
      <Dialog open={templateDialog} onOpenChange={setTemplateDialog}>
        <DialogContent className="max-w-2xl" data-testid="template-dialog">
          <DialogHeader>
            <DialogTitle className="font-serif">Template Library — {labelFor(activeTab)}</DialogTitle>
            <DialogDescription>Simpan dokumen ini sebagai template, atau muat template yang sudah tersimpan.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="border border-slate-200 rounded-md p-3 bg-slate-50/50">
              <p className="text-xs font-medium text-slate-700 mb-2">Simpan dokumen saat ini sebagai template:</p>
              <div className="flex gap-2">
                <Input
                  placeholder="Nama template..."
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  data-testid="template-name-input"
                />
                <Input
                  placeholder="Kategori (AMI, Monev, dll)"
                  value={tplCategory}
                  onChange={(e) => setTplCategory(e.target.value)}
                  className="w-44"
                  data-testid="template-category-input"
                />
                <button
                  onClick={handleSaveTemplate}
                  data-testid="save-template-btn"
                  className="btn-primary px-3 py-2 rounded-md text-sm whitespace-nowrap"
                >
                  Simpan
                </button>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2" data-testid="templates-list">
              {templates.length === 0 ? (
                <p className="text-sm text-slate-400 italic text-center py-8">
                  Belum ada template tersimpan untuk tipe ini
                </p>
              ) : (
                templates.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => applyTemplate(t)}
                    data-testid={`template-item-${t.id}`}
                    className="w-full text-left border border-slate-200 rounded-md p-3 hover:bg-slate-50 hover:border-[var(--color-primary)] transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-medium text-sm text-slate-900">{t.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{t.description}</div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {t.event_category}
                      </Badge>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmptyDocState({ onGenerate, loading }) {
  return (
    <div
      className="document-canvas min-h-[600px] flex flex-col items-center justify-center p-20 text-center"
      data-testid="empty-doc-state"
    >
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
        style={{ background: "color-mix(in srgb, var(--color-primary) 8%, white)" }}
      >
        <Wand2 size={28} strokeWidth={1.5} style={{ color: "var(--color-primary)" }} />
      </div>
      <h3 className="font-serif text-xl font-bold text-slate-900 mb-2 tracking-tight">
        Dokumen Belum Dibuat
      </h3>
      <p className="text-sm text-slate-500 max-w-md mb-6 leading-relaxed">
        Lengkapi formulir di sebelah kiri, lalu klik tombol generate untuk membuat draf dokumen yang siap diedit.
      </p>
      <button
        onClick={onGenerate}
        disabled={loading}
        data-testid="empty-generate-btn"
        className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-sm font-medium"
      >
        {loading ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
        Generate Draf Sekarang
      </button>
    </div>
  );
}
