import { useEffect, useState } from "react";
import { useSettings } from "../lib/SettingsContext";
import { uploadImage } from "../lib/apiClient";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Plus, Trash2, Upload, Save, RotateCcw, Building2, Briefcase, ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import TagInput from "../components/TagInput";

const PRESET_COLORS = [
  { name: "Academic Blue", primary: "#1e40af", secondary: "#475569", accent: "#f59e0b" },
  { name: "Forest Green", primary: "#15803d", secondary: "#475569", accent: "#ca8a04" },
  { name: "Royal Purple", primary: "#6d28d9", secondary: "#475569", accent: "#db2777" },
  { name: "Crimson", primary: "#b91c1c", secondary: "#475569", accent: "#0891b2" },
  { name: "Slate Pro", primary: "#0f172a", secondary: "#64748b", accent: "#0ea5e9" },
];

const UNIT_TYPES = [
  { value: "lembaga", label: "Lembaga (LPPM, LP3M, dll)" },
  { value: "biro", label: "Biro (BAU, BAAK, dll)" },
  { value: "upt", label: "UPT (Perpustakaan, Lab, dll)" },
  { value: "unit", label: "Unit Kerja Lain" },
];

const genId = () =>
  (typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

export default function SettingsPage() {
  const { settings, save } = useSettings();
  const [local, setLocal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [expandedFac, setExpandedFac] = useState({});

  useEffect(() => {
    if (settings) {
      const cloned = JSON.parse(JSON.stringify(settings));
      // Ensure arrays exist
      cloned.faculties = cloned.faculties || [];
      cloned.org_units = cloned.org_units || [];
      cloned.custom_tags = cloned.custom_tags || [];
      setLocal(cloned);
    }
  }, [settings]);

  if (!local) {
    return (
      <div className="flex-1 flex items-center justify-center text-slate-500" data-testid="settings-loading">
        Memuat...
      </div>
    );
  }

  const update = (path, value) => {
    setLocal((prev) => {
      const next = { ...prev };
      const keys = path.split(".");
      let cur = next;
      for (let i = 0; i < keys.length - 1; i++) {
        cur[keys[i]] = Array.isArray(cur[keys[i]]) ? [...cur[keys[i]]] : { ...cur[keys[i]] };
        cur = cur[keys[i]];
      }
      cur[keys[keys.length - 1]] = value;
      return next;
    });
  };

  // ---- Signers ----
  const handleAddSigner = () => {
    setLocal((prev) => ({
      ...prev,
      signers: [...prev.signers, { name: "", title: "", nip: "" }],
    }));
  };
  const handleRemoveSigner = (i) => {
    setLocal((prev) => ({ ...prev, signers: prev.signers.filter((_, idx) => idx !== i) }));
  };

  // ---- Faculties ----
  const addFaculty = () => {
    setLocal((prev) => ({
      ...prev,
      faculties: [...prev.faculties, { id: genId(), name: "", study_programs: [] }],
    }));
  };
  const removeFaculty = (id) => {
    setLocal((prev) => ({ ...prev, faculties: prev.faculties.filter((f) => f.id !== id) }));
  };
  const updateFaculty = (id, name) => {
    setLocal((prev) => ({
      ...prev,
      faculties: prev.faculties.map((f) => (f.id === id ? { ...f, name } : f)),
    }));
  };
  const addProdi = (facId) => {
    setLocal((prev) => ({
      ...prev,
      faculties: prev.faculties.map((f) =>
        f.id === facId
          ? { ...f, study_programs: [...f.study_programs, { id: genId(), name: "" }] }
          : f
      ),
    }));
    setExpandedFac((e) => ({ ...e, [facId]: true }));
  };
  const updateProdi = (facId, prodiId, name) => {
    setLocal((prev) => ({
      ...prev,
      faculties: prev.faculties.map((f) =>
        f.id === facId
          ? {
              ...f,
              study_programs: f.study_programs.map((p) =>
                p.id === prodiId ? { ...p, name } : p
              ),
            }
          : f
      ),
    }));
  };
  const removeProdi = (facId, prodiId) => {
    setLocal((prev) => ({
      ...prev,
      faculties: prev.faculties.map((f) =>
        f.id === facId
          ? { ...f, study_programs: f.study_programs.filter((p) => p.id !== prodiId) }
          : f
      ),
    }));
  };

  // ---- Org Units ----
  const addOrgUnit = () => {
    setLocal((prev) => ({
      ...prev,
      org_units: [...prev.org_units, { id: genId(), name: "", type: "unit" }],
    }));
  };
  const updateOrgUnit = (id, field, val) => {
    setLocal((prev) => ({
      ...prev,
      org_units: prev.org_units.map((u) => (u.id === id ? { ...u, [field]: val } : u)),
    }));
  };
  const removeOrgUnit = (id) => {
    setLocal((prev) => ({ ...prev, org_units: prev.org_units.filter((u) => u.id !== id) }));
  };

  // ---- Image upload ----
  const handleUploadImage = async (file, type) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result;
      try {
        await uploadImage({ image_base64: base64, image_type: type });
        update(type === "logo" ? "logo_base64" : "letterhead_base64", base64);
        toast.success(`${type === "logo" ? "Logo" : "Kop Surat"} berhasil di-upload`);
      } catch {
        toast.error("Gagal upload");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await save(local);
      toast.success("Pengaturan disimpan");
    } catch {
      toast.error("Gagal menyimpan pengaturan");
    } finally {
      setSaving(false);
    }
  };

  const applyPreset = (preset) => {
    setLocal((prev) => ({
      ...prev,
      theme: { primary: preset.primary, secondary: preset.secondary, accent: preset.accent },
    }));
  };

  return (
    <div className="flex-1 overflow-y-auto" data-testid="settings-page">
      <div className="max-w-4xl mx-auto p-6 md:p-10">
        <div className="flex items-start justify-between mb-8 flex-wrap gap-3">
          <div>
            <h1 className="font-serif text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              Pengaturan Institusi
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Konfigurasi institusi, fakultas, unit kerja, penandatangan, branding, dan tema
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            data-testid="save-settings-btn"
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-sm font-medium disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>

        {/* Institution */}
        <Section title="Data Institusi" icon={<Building2 size={16} />}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nama Kampus / Perguruan Tinggi">
              <Input
                data-testid="campus-name-input"
                value={local.campus_name || ""}
                onChange={(e) => update("campus_name", e.target.value)}
              />
            </Field>
            <Field label="Tingkat Tata Kelola Default">
              <Select
                value={local.governance_level}
                onValueChange={(v) => update("governance_level", v)}
              >
                <SelectTrigger data-testid="governance-level-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Rektorat">Rektorat</SelectItem>
                  <SelectItem value="Fakultas">Fakultas</SelectItem>
                  <SelectItem value="Program Studi">Program Studi</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Alamat" className="md:col-span-2">
              <Textarea
                data-testid="address-input"
                value={local.address || ""}
                onChange={(e) => update("address", e.target.value)}
                rows={2}
              />
            </Field>
            <Field label="Bahasa Default">
              <Select value={local.language} onValueChange={(v) => update("language", v)}>
                <SelectTrigger data-testid="language-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="id">Bahasa Indonesia</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Format Nomor Dokumen">
              <Input
                data-testid="number-format-input"
                value={local.document_number_format || ""}
                onChange={(e) => update("document_number_format", e.target.value)}
                placeholder="{seq}/UN/{type}/{month_roman}/{year}"
                className="font-mono text-xs"
              />
            </Field>
          </div>
        </Section>

        {/* Faculties & Study Programs */}
        <Section
          title="Fakultas & Program Studi"
          icon={<Briefcase size={16} />}
          action={
            <button
              onClick={addFaculty}
              data-testid="add-faculty-btn"
              className="text-xs inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50"
            >
              <Plus size={13} /> Tambah Fakultas
            </button>
          }
        >
          {local.faculties.length === 0 ? (
            <p className="text-sm text-slate-400 italic">Belum ada fakultas. Klik "Tambah Fakultas" untuk memulai.</p>
          ) : (
            <div className="space-y-3">
              {local.faculties.map((f, fi) => (
                <div key={f.id} className="border border-slate-200 rounded-md bg-slate-50/40" data-testid={`faculty-${fi}`}>
                  <div className="flex items-center gap-2 p-3">
                    <button
                      type="button"
                      onClick={() => setExpandedFac((e) => ({ ...e, [f.id]: !e[f.id] }))}
                      className="text-slate-500 hover:text-slate-700"
                      data-testid={`faculty-toggle-${fi}`}
                    >
                      {expandedFac[f.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    <Input
                      placeholder="Nama Fakultas (mis: Fakultas Teknik)"
                      value={f.name}
                      onChange={(e) => updateFaculty(f.id, e.target.value)}
                      className="flex-1 bg-white"
                      data-testid={`faculty-name-${fi}`}
                    />
                    <Badge2 count={f.study_programs.length} label="prodi" />
                    <button
                      onClick={() => removeFaculty(f.id)}
                      data-testid={`remove-faculty-${fi}`}
                      className="p-1.5 rounded hover:bg-red-100 text-slate-600 hover:text-red-700"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  {expandedFac[f.id] && (
                    <div className="border-t border-slate-200 p-3 space-y-2 bg-white">
                      {f.study_programs.map((p, pi) => (
                        <div key={p.id} className="flex items-center gap-2" data-testid={`prodi-${fi}-${pi}`}>
                          <div className="w-4 text-center text-slate-400 text-xs">↳</div>
                          <Input
                            placeholder="Nama Program Studi"
                            value={p.name}
                            onChange={(e) => updateProdi(f.id, p.id, e.target.value)}
                            className="flex-1"
                            data-testid={`prodi-name-${fi}-${pi}`}
                          />
                          <button
                            onClick={() => removeProdi(f.id, p.id)}
                            data-testid={`remove-prodi-${fi}-${pi}`}
                            className="p-1.5 rounded hover:bg-red-100 text-slate-500 hover:text-red-700"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button
                        onClick={() => addProdi(f.id)}
                        data-testid={`add-prodi-${fi}`}
                        className="text-xs inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[var(--color-primary)] hover:bg-slate-100"
                      >
                        <Plus size={12} /> Tambah Prodi
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Org Units */}
        <Section
          title="Unit Kerja / Lembaga (Non-Fakultas)"
          icon={<Building2 size={16} />}
          action={
            <button
              onClick={addOrgUnit}
              data-testid="add-org-unit-btn"
              className="text-xs inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50"
            >
              <Plus size={13} /> Tambah Unit
            </button>
          }
        >
          {local.org_units.length === 0 ? (
            <p className="text-sm text-slate-400 italic">
              Belum ada unit kerja. Tambahkan LPPM, Perpustakaan, BAU, dll.
            </p>
          ) : (
            <div className="space-y-2">
              {local.org_units.map((u, ui) => (
                <div key={u.id} className="grid grid-cols-12 gap-2 items-center" data-testid={`org-unit-${ui}`}>
                  <Input
                    placeholder="Nama unit (mis: LPPM, Perpustakaan)"
                    value={u.name}
                    onChange={(e) => updateOrgUnit(u.id, "name", e.target.value)}
                    className="col-span-7"
                    data-testid={`org-unit-name-${ui}`}
                  />
                  <Select value={u.type} onValueChange={(v) => updateOrgUnit(u.id, "type", v)}>
                    <SelectTrigger className="col-span-4" data-testid={`org-unit-type-${ui}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {UNIT_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <button
                    onClick={() => removeOrgUnit(u.id)}
                    data-testid={`remove-org-unit-${ui}`}
                    className="col-span-1 p-1.5 rounded hover:bg-red-100 text-slate-600 hover:text-red-700 justify-self-center"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* Custom Tags */}
        <Section title="Tag Kategori Kegiatan">
          <p className="text-xs text-slate-500 mb-3">
            Tag yang sering Anda pakai (mis: AMI, Monev, RTM, RAPIM). Akan muncul sebagai saran cepat di Workspace.
          </p>
          <TagInput
            value={local.custom_tags}
            onChange={(v) => update("custom_tags", v)}
            placeholder="Ketik nama kategori, tekan Enter..."
            testId="custom-tags"
          />
        </Section>

        {/* Signers */}
        <Section
          title="Penandatangan"
          action={
            <button
              onClick={handleAddSigner}
              data-testid="add-signer-btn"
              className="text-xs inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-50"
            >
              <Plus size={13} /> Tambah
            </button>
          }
        >
          <div className="space-y-4">
            {local.signers.map((s, i) => (
              <div
                key={i}
                className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 border border-slate-200 rounded-md bg-slate-50/40"
                data-testid={`signer-${i}`}
              >
                <Field label="Nama Lengkap & Gelar" className="md:col-span-5">
                  <Input
                    value={s.name}
                    onChange={(e) => {
                      const next = [...local.signers];
                      next[i] = { ...next[i], name: e.target.value };
                      update("signers", next);
                    }}
                    data-testid={`signer-name-${i}`}
                  />
                </Field>
                <Field label="Jabatan" className="md:col-span-4">
                  <Input
                    value={s.title}
                    onChange={(e) => {
                      const next = [...local.signers];
                      next[i] = { ...next[i], title: e.target.value };
                      update("signers", next);
                    }}
                    data-testid={`signer-title-${i}`}
                  />
                </Field>
                <Field label="NIP" className="md:col-span-2">
                  <Input
                    value={s.nip}
                    onChange={(e) => {
                      const next = [...local.signers];
                      next[i] = { ...next[i], nip: e.target.value };
                      update("signers", next);
                    }}
                    data-testid={`signer-nip-${i}`}
                  />
                </Field>
                <div className="md:col-span-1 flex items-end justify-end">
                  <button
                    onClick={() => handleRemoveSigner(i)}
                    data-testid={`remove-signer-${i}`}
                    className="p-2 rounded hover:bg-red-100 text-slate-600 hover:text-red-700"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* Branding */}
        <Section title="Logo & Kop Surat">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <UploadCard
              title="Logo Institusi"
              description="Tampil di sidebar aplikasi"
              imageBase64={local.logo_base64}
              onUpload={(f) => handleUploadImage(f, "logo")}
              onClear={() => update("logo_base64", null)}
              testId="logo-upload"
            />
            <UploadCard
              title="Kop Surat (Header)"
              description="Akan disematkan di atas dokumen saat export"
              imageBase64={local.letterhead_base64}
              onUpload={(f) => handleUploadImage(f, "letterhead")}
              onClear={() => update("letterhead_base64", null)}
              testId="letterhead-upload"
            />
          </div>
        </Section>

        {/* Theme */}
        <Section title="Kustomisasi Tema">
          <div className="space-y-4">
            <div>
              <Label className="text-xs font-medium text-slate-700 mb-2 block">Preset Warna</Label>
              <div className="flex flex-wrap gap-2">
                {PRESET_COLORS.map((p) => (
                  <button
                    key={p.name}
                    onClick={() => applyPreset(p)}
                    data-testid={`preset-${p.name.toLowerCase().replace(/\s+/g, "-")}`}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-slate-200 text-xs hover:bg-slate-50"
                  >
                    <div className="flex gap-0.5">
                      <span className="w-3 h-3 rounded-sm" style={{ background: p.primary }} />
                      <span className="w-3 h-3 rounded-sm" style={{ background: p.accent }} />
                    </div>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <ColorField
                label="Warna Primer"
                value={local.theme?.primary || "#1e40af"}
                onChange={(v) => update("theme.primary", v)}
                testId="theme-primary"
              />
              <ColorField
                label="Warna Sekunder"
                value={local.theme?.secondary || "#475569"}
                onChange={(v) => update("theme.secondary", v)}
                testId="theme-secondary"
              />
              <ColorField
                label="Warna Aksen"
                value={local.theme?.accent || "#f59e0b"}
                onChange={(v) => update("theme.accent", v)}
                testId="theme-accent"
              />
            </div>
          </div>
        </Section>

        <div className="mt-8 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-sm font-medium disabled:opacity-60"
          >
            <Save size={15} />
            {saving ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, icon, action, children }) {
  return (
    <div className="mb-8 border border-slate-200 rounded-md bg-white p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif font-bold text-lg text-slate-900 tracking-tight flex items-center gap-2">
          {icon && <span className="text-[var(--color-primary)]">{icon}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </div>
  );
}

function Field({ label, children, className = "" }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-xs font-medium text-slate-700">{label}</Label>
      {children}
    </div>
  );
}

function ColorField({ label, value, onChange, testId }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-slate-700">{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          data-testid={`${testId}-picker`}
          className="w-10 h-10 border border-slate-200 rounded cursor-pointer"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          data-testid={`${testId}-input`}
          className="font-mono text-xs"
        />
      </div>
    </div>
  );
}

function Badge2({ count, label }) {
  return (
    <span className="text-[10px] px-2 py-1 rounded-full bg-slate-100 text-slate-600 whitespace-nowrap">
      {count} {label}
    </span>
  );
}

function UploadCard({ title, description, imageBase64, onUpload, onClear, testId }) {
  return (
    <div className="border border-dashed border-slate-300 rounded-md p-4 bg-slate-50/30">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-sm font-medium text-slate-800">{title}</div>
          <div className="text-xs text-slate-500">{description}</div>
        </div>
      </div>
      {imageBase64 ? (
        <div className="space-y-2">
          <div className="bg-white border border-slate-200 rounded p-2 flex items-center justify-center">
            <img
              src={imageBase64}
              alt={title}
              className="max-h-32 object-contain"
              data-testid={`${testId}-preview`}
            />
          </div>
          <div className="flex gap-2">
            <label className="flex-1 cursor-pointer">
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUpload(f);
                }}
                data-testid={`${testId}-input`}
              />
              <div className="text-center px-3 py-2 rounded-md border border-slate-200 text-xs hover:bg-slate-100 transition-colors">
                <RotateCcw size={12} className="inline mr-1" /> Ganti
              </div>
            </label>
            <button
              onClick={onClear}
              data-testid={`${testId}-clear`}
              className="px-3 py-2 rounded-md border border-slate-200 text-xs text-red-600 hover:bg-red-50"
            >
              <Trash2 size={12} className="inline mr-1" /> Hapus
            </button>
          </div>
        </div>
      ) : (
        <label className="block cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onUpload(f);
            }}
            data-testid={`${testId}-input`}
          />
          <div className="border border-slate-200 border-dashed bg-white rounded p-6 text-center hover:bg-slate-50 transition-colors">
            <Upload size={20} strokeWidth={1.5} className="mx-auto text-slate-400 mb-2" />
            <p className="text-xs text-slate-500">Klik untuk upload gambar</p>
            <p className="text-[10px] text-slate-400 mt-1">PNG, JPG (max 5MB)</p>
          </div>
        </label>
      )}
    </div>
  );
}
