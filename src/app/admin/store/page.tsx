"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

interface P {
  id: string; slug: string; name: string; shortDesc: string; fullDesc: string;
  category: string; subcategory?: string; image?: string; gallery?: string;
  filePath?: string; fileName?: string; regularPrice: number; salePrice?: number;
  format: string; whatsIncluded: string; targetAudience: string; benefits: string;
  requirements: string; license: string; relatedSlugs?: string; bumpSlug?: string;
  ctaType?: string; ctaLabel?: string;
  urgencyNote?: string; socialProofNote?: string; guaranteeNote?: string;
  seoTitle?: string; seoDescription?: string; status: string; featured: boolean;
}

const EMPTY: Partial<P> = {
  slug: "", name: "", shortDesc: "", fullDesc: "", category: "Education", subcategory: "",
  format: "PDF", whatsIncluded: "", targetAudience: "", benefits: "", requirements: "",
  license: "Personal use only - print for your household/classroom",
  regularPrice: 0, status: "draft", featured: false, ctaType: "buy",
};

const fmt = (p?: number) => ((p ?? 0) / 100).toLocaleString("en-IN");

function GalleryUpload({ value, onChange }: { value: string; onChange: (json: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const urls: string[] = (() => { try { return JSON.parse(value || "[]"); } catch { return []; } })();

  const save = (list: string[]) => onChange(JSON.stringify(list));

  const uploadFiles = async (files: FileList) => {
    setErr(null); setBusy(true);
    try {
      const next = [...urls];
      for (const file of Array.from(files)) {
        const res = await fetch("/api/admin/upload-url", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "image", fileName: file.name }),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Upload failed");
        const put = await fetch(j.uploadUrl, { method: "PUT", headers: { "x-upsert": "true" }, body: file });
        if (!put.ok) throw new Error(`Storage upload failed (${put.status})`);
        next.push(j.publicUrl);
      }
      save(next);
    } catch (e: any) { setErr(e.message || "Upload failed"); } finally {
      setBusy(false); if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/60">Gallery images</span>
      <div className="rounded-xl border border-white/10 bg-black/40 p-3">
        {urls.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {urls.map((u, i) => (
              <span key={i} className="relative">
                <img src={u} alt="" className="h-14 w-20 rounded-lg object-cover" />
                <button
                  type="button"
                  aria-label={`Remove image ${i + 1}`}
                  onClick={() => save(urls.filter((_, k) => k !== i))}
                  className="absolute -right-1.5 -top-1.5 cursor-pointer rounded-full bg-red-500/90 px-1.5 text-[10px] font-bold text-white"
                >✕</button>
              </span>
            ))}
          </div>
        )}
        <input ref={inputRef} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.avif" multiple hidden onChange={(ev) => { if (ev.target.files?.length) uploadFiles(ev.target.files); }} />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="cursor-pointer rounded-lg border border-white/15 px-3.5 py-2 text-xs font-bold text-white/80 transition hover:bg-white/10 disabled:opacity-50">
          {busy ? "Uploading…" : `+ Add images${urls.length ? ` (${urls.length} in gallery)` : ""}`}
        </button>
        {err && <p className="mt-1.5 text-xs text-red-300">{err}</p>}
      </div>
      <span className="mt-1 block text-xs text-white/40">All images shown on the landing page — buyers click thumbnails to switch the main preview.</span>
    </div>
  );
}

function UploadRow({ label, hint, accept, kind, current, onDone }: {
  label: string; hint: string; accept: string; kind: "image" | "delivery";
  current: string; onDone: (urlOrPath: string, fileName?: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = async (file: File) => {
    setErr(null); setBusy(true); setPct(0);
    try {
      const res = await fetch("/api/admin/upload-url", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, fileName: file.name }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Upload failed");
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", j.uploadUrl);
        xhr.setRequestHeader("x-upsert", "true");
        xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setPct(Math.round((ev.loaded / ev.total) * 100)); };
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Storage upload failed (${xhr.status})`)));
        xhr.onerror = () => reject(new Error("Storage upload failed"));
        xhr.send(file);
      });
      onDone(kind === "image" ? j.publicUrl : j.path, file.name);
      setPct(100);
      setTimeout(() => setPct(null), 800);
    } catch (e: any) {
      setErr(e.message || "Upload failed");
      setPct(null);
    } finally { setBusy(false); if (inputRef.current) inputRef.current.value = ""; }
  };

  return (
    <div>
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/60">{label}</span>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-3">
        {kind === "image" && current ? (
          <img src={current} alt="" className="h-12 w-16 rounded-lg object-cover" />
        ) : null}
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-white/50">{current ? current : "Nothing uploaded yet"}</p>
          {pct !== null && (
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
            </div>
          )}
          {err && <p className="mt-1 text-xs text-red-300">{err}</p>}
        </div>
        <input ref={inputRef} type="file" accept={accept} hidden onChange={(ev) => { const f = ev.target.files?.[0]; if (f) upload(f); }} />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="shrink-0 cursor-pointer rounded-lg border border-white/15 px-3.5 py-2 text-xs font-bold text-white/80 transition hover:bg-white/10 disabled:opacity-50"
        >
          {busy ? `Uploading ${pct ?? 0}%` : "Upload file"}
        </button>
      </div>
      <span className="mt-1 block text-xs text-white/40">{hint}</span>
    </div>
  );
}

interface Cat { id: string; slug: string; name: string; description: string; productCount: number }

function CategoriesManager({ onToast, cats, reload }: { onToast: (m: string) => void; cats: Cat[]; reload: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const add = async () => {
    if (!name.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/admin/categories", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || "Failed");
      setName("");
      onToast(`Category "${j.category.name}" added`);
      reload();
    } catch (e: any) { onToast(e.message); } finally { setBusy(false); }
  };

  const rename = async (c: Cat) => {
    const next = prompt(`Rename category "${c.name}" to:`, c.name);
    if (!next || next.trim() === c.name) return;
    const res = await fetch("/api/admin/categories", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, name: next.trim() }) });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { onToast("Category renamed — products updated"); reload(); } else onToast(j.error || "Failed");
  };

  const remove = async (c: Cat) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    const res = await fetch(`/api/admin/categories?id=${c.id}`, { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { onToast("Category deleted"); reload(); } else onToast(j.error || "Failed");
  };

  return (
    <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Categories</h2>
          <p className="text-xs text-white/45">Master list for the storefront. A category appears publicly once a product uses it.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="New category name (e.g. Numbers & Counting)"
            className={inputCls + " flex-1 sm:w-72"}
          />
          <button onClick={add} disabled={busy || !name.trim()} className="shrink-0 cursor-pointer rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-50">
            Add
          </button>
        </div>
      </div>
      {cats.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {cats.map((c) => (
            <span key={c.id} className="group flex items-center gap-2 rounded-full border border-white/10 bg-black/30 py-1.5 pl-3.5 pr-1.5 text-sm text-white/80">
              {c.name}
              <span className="text-[10px] font-bold text-white/35">{c.productCount}</span>
              <button onClick={() => rename(c)} aria-label={`Rename ${c.name}`} className="cursor-pointer rounded-full px-1.5 text-xs text-white/40 transition hover:bg-white/10 hover:text-white">✎</button>
              <button onClick={() => remove(c)} aria-label={`Delete ${c.name}`} className="cursor-pointer rounded-full px-1.5 text-xs text-white/40 transition hover:bg-red-500/20 hover:text-red-300">✕</button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-white/60">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-white/40">{hint}</span>}
    </label>
  );
}
const inputCls = "w-full rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition focus:border-amber-400/50 focus:ring-2 focus:ring-amber-400/20";

export default function AdminStorePage() {
  const { data: session, status } = useSession();
  const role = (session?.user as any)?.role || "user";
  const isAdmin = role === "super_admin" || role === "admin" || (session?.user as any)?.isAdmin;

  const [products, setProducts] = useState<P[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<P> | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<"basics" | "content" | "delivery" | "marketing" | "seo">("basics");

  const show = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  const loadCats = useCallback(() => {
    fetch("/api/admin/categories")
      .then((r) => (r.ok ? r.json() : { categories: [] }))
      .then((j) => setCats(j.categories || []))
      .catch(() => {});
  }, []);

  const load = useCallback(() => {
    setLoading(true);
    loadCats();
    fetch("/api/admin/products")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => setProducts(j.products || []))
      .catch(() => show("Failed to load products"))
      .finally(() => setLoading(false));
  }, [loadCats]);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const save = async () => {
    if (!editing?.name?.trim() || !editing?.slug?.trim()) { show("Name and slug are required"); setTab("basics"); return; }
    setSaving(true);
    try {
      const isNew = !editing.id;
      const res = await fetch("/api/admin/products", {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Save failed");
      show(isNew ? "Product created (draft)" : "Saved");
      setEditing(null);
      load();
    } catch (e: any) { show(e.message); } finally { setSaving(false); }
  };

  const toggleStatus = async (p: P) => {
    const next = p.status === "published" ? "draft" : "published";
    if (next === "published" && !p.filePath) { show("Add a delivery file (Google Drive link or storage path) before publishing"); setEditing(p); setTab("delivery"); return; }
    const res = await fetch("/api/admin/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, status: next }) });
    if (res.ok) { show(next === "published" ? "Published" : "Unpublished"); load(); } else show("Failed");
  };

  const toggleFeatured = async (p: P) => {
    const res = await fetch("/api/admin/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, featured: !p.featured }) });
    if (res.ok) { load(); } else show("Failed");
  };

  const remove = async (p: P) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    const res = await fetch(`/api/admin/products?id=${p.id}`, { method: "DELETE" });
    const j = await res.json().catch(() => ({}));
    if (res.ok) { show(j.unpublished ? "Has paid orders — unpublished instead" : "Deleted"); load(); } else show("Delete failed");
  };

  if (status === "loading") return <div className="grid min-h-screen place-items-center bg-[#06060A] text-white">Loading…</div>;
  if (status !== "authenticated" || !isAdmin) return (
    <div className="grid min-h-screen place-items-center bg-[#06060A] p-6">
      <div className="glass-card w-full max-w-md rounded-2xl p-8 text-center text-white">
        <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>Admin — sign in required</h1>
        <p className="mt-2 text-sm text-white/60">Sign in with an admin account to manage the marketplace.</p>
        <Link href="/" className="mt-6 inline-block rounded-full bg-white px-6 py-3 font-bold text-black">Back to store →</Link>
      </div>
    </div>
  );

  const e = editing;
  const set = (k: keyof P, v: any) => setEditing((prev) => ({ ...prev, [k]: v }));

  return (
    <div className="min-h-screen bg-[#06060A] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#06060A]/90 backdrop-blur-xl">
        <div className="container mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-amber-400 font-black text-black">A</div>
            <div>
              <div className="text-sm font-black tracking-widest">MARKETPLACE ADMIN</div>
              <div className="text-xs text-white/50">{session.user?.email}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-white/70 transition hover:bg-white/5">View store</Link>
            <button onClick={() => { setEditing({ ...EMPTY }); setTab("basics"); }} className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300">+ New product</button>
          </div>
        </div>
      </header>

      <main className="container mx-auto max-w-6xl px-4 py-8">
        <CategoriesManager cats={cats} onToast={show} reload={loadCats} />

        {loading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-16 animate-pulse rounded-2xl bg-white/5" />)}</div>
        ) : (
          <div className="space-y-3">
            {products.map((p) => (
              <div key={p.id} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#14141d] to-[#06060A]">
                  {p.image ? <img src={p.image} alt="" className="h-full w-full object-cover" /> : <span className="text-sm font-bold text-amber-400/40" style={{ fontFamily: "var(--font-cormorant)" }}>{p.name.slice(0, 1)}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate font-semibold text-white">{p.name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${p.status === "published" ? "bg-emerald-400/15 text-emerald-300" : "bg-white/10 text-white/50"}`}>{p.status}</span>
                    {p.featured && <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">Featured</span>}
                    {p.ctaType === "access" && <span className="rounded-full bg-sky-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">Access</span>}
                    {!p.filePath && <span className="rounded-full bg-red-400/10 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-red-300">No file</span>}
                  </div>
                  <p className="truncate text-xs text-white/45">{p.slug} · {p.category} · ₹{fmt(p.salePrice ?? p.regularPrice)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button onClick={() => toggleStatus(p)} className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition ${p.status === "published" ? "border border-white/10 text-white/60 hover:bg-white/5" : "bg-emerald-500/90 text-white hover:bg-emerald-400"}`}>
                    {p.status === "published" ? "Unpublish" : "Publish"}
                  </button>
                  <button onClick={() => toggleFeatured(p)} className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-white/60 transition hover:bg-white/5">{p.featured ? "★" : "☆"}</button>
                  <button onClick={() => { setEditing(p); setTab("basics"); }} className="cursor-pointer rounded-lg border border-white/10 px-3 py-1.5 text-xs font-bold text-white/70 transition hover:bg-white/5">Edit</button>
                  <button onClick={() => remove(p)} className="cursor-pointer rounded-lg border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-300 transition hover:bg-red-500/10">Delete</button>
                </div>
              </div>
            ))}
            {products.length === 0 && <p className="py-12 text-center text-white/40">No products yet. Create your first one.</p>}
          </div>
        )}
      </main>

      {/* Editor drawer */}
      {e && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/70 backdrop-blur-sm" role="dialog" aria-modal="true" onClick={(ev) => { if (ev.target === ev.currentTarget) setEditing(null); }}>
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-white/10 bg-[#0A0A12]">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="text-xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>{e.id ? "Edit product" : "New product"}</h2>
              <div className="flex items-center gap-2">
                <button onClick={save} disabled={saving} className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-60">{saving ? "Saving…" : "Save"}</button>
                <button onClick={() => setEditing(null)} className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm text-white/60 transition hover:bg-white/5">Close</button>
              </div>
            </div>

            <div className="flex gap-1 border-b border-white/10 px-6 pt-3">
              {(["basics", "content", "delivery", "marketing", "seo"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`cursor-pointer rounded-t-lg px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${tab === t ? "bg-white/10 text-amber-300" : "text-white/40 hover:text-white/70"}`}>{t}</button>
              ))}
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
              {tab === "basics" && (
                <>
                  <Field label="Name"><input className={inputCls} value={e.name || ""} onChange={(ev) => set("name", ev.target.value)} placeholder="2000+ Pages Worksheet Bundle" /></Field>
                  <Field label="Slug" hint="URL: /store/products/your-slug — lowercase, hyphens"><input className={inputCls} value={e.slug || ""} onChange={(ev) => set("slug", ev.target.value)} placeholder="2000-worksheets-final" /></Field>
                  <Field label="Short description" hint="Shown on cards and SEO (keep under 160 chars)"><textarea rows={2} className={inputCls} value={e.shortDesc || ""} onChange={(ev) => set("shortDesc", ev.target.value)} /></Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Category">
                      <input className={inputCls} list="category-options" value={e.category || ""} onChange={(ev) => set("category", ev.target.value)} placeholder="Education" />
                      <datalist id="category-options">
                        {cats.map((c) => <option key={c.id} value={c.name} />)}
                      </datalist>
                    </Field>
                    <Field label="Subcategory"><input className={inputCls} value={e.subcategory || ""} onChange={(ev) => set("subcategory", ev.target.value)} placeholder="Worksheets" /></Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="Regular price (₹)"><input type="number" min={0} className={inputCls} value={e.regularPrice != null ? e.regularPrice / 100 : 0} onChange={(ev) => set("regularPrice", Math.round(Number(ev.target.value) * 100))} /></Field>
                    <Field label="Sale price (₹)" hint="Leave empty for none"><input type="number" min={0} className={inputCls} value={e.salePrice != null ? e.salePrice / 100 : ""} onChange={(ev) => set("salePrice", ev.target.value === "" ? null : Math.round(Number(ev.target.value) * 100))} /></Field>
                    <Field label="Format"><input className={inputCls} value={e.format || "PDF"} onChange={(ev) => set("format", ev.target.value)} /></Field>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-white/60">Call to action</p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${e.ctaType !== "access" ? "border-amber-300/40 bg-amber-400/10" : "border-white/10"}`}>
                        <input type="radio" name="ctaType" checked={e.ctaType !== "access"} onChange={() => set("ctaType", "buy")} className="mt-0.5 h-4 w-4 accent-amber-400" />
                        <span>
                          <span className="block text-sm font-bold text-white">Buy Now — payment</span>
                          <span className="block text-xs text-white/50">Buyer pays via Razorpay / Paytm / PayU / PayPal, then downloads.</span>
                        </span>
                      </label>
                      <label className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${e.ctaType === "access" ? "border-amber-300/40 bg-amber-400/10" : "border-white/10"}`}>
                        <input type="radio" name="ctaType" checked={e.ctaType === "access"} onChange={() => set("ctaType", "access")} className="mt-0.5 h-4 w-4 accent-amber-400" />
                        <span>
                          <span className="block text-sm font-bold text-white">Access Now — no payment</span>
                          <span className="block text-xs text-white/50">Button opens a link directly (e.g. the LINGAUX platform).</span>
                        </span>
                      </label>
                    </div>
                    <div className="mt-3">
                      <Field label="CTA label" hint="Optional — defaults to 'Buy Now' or 'Access Now'"><input className={inputCls} value={e.ctaLabel || ""} onChange={(ev) => set("ctaLabel", ev.target.value)} placeholder={e.ctaType === "access" ? "Access the Academy" : "Buy Now"} /></Field>
                    </div>
                  </div>
                  <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-4">
                    <input type="checkbox" checked={!!e.featured} onChange={(ev) => set("featured", ev.target.checked)} className="h-4 w-4 accent-amber-400" />
                    <span className="text-sm text-white/75">Feature on homepage</span>
                  </label>
                </>
              )}

              {tab === "content" && (
                <>
                  <Field label="What's inside" hint="One item per line — shown as a checklist"><textarea rows={6} className={inputCls} value={e.whatsIncluded || ""} onChange={(ev) => set("whatsIncluded", ev.target.value)} /></Field>
                  <Field label="Benefits" hint="One per line — 'Why you'll love it'"><textarea rows={5} className={inputCls} value={e.benefits || ""} onChange={(ev) => set("benefits", ev.target.value)} /></Field>
                  <Field label="Who it's for" hint="One per line"><textarea rows={4} className={inputCls} value={e.targetAudience || ""} onChange={(ev) => set("targetAudience", ev.target.value)} /></Field>
                  <Field label="Full description"><textarea rows={6} className={inputCls} value={e.fullDesc || ""} onChange={(ev) => set("fullDesc", ev.target.value)} /></Field>
                  <Field label="Requirements" hint="One per line"><textarea rows={3} className={inputCls} value={e.requirements || ""} onChange={(ev) => set("requirements", ev.target.value)} /></Field>
                  <Field label="License"><textarea rows={2} className={inputCls} value={e.license || ""} onChange={(ev) => set("license", ev.target.value)} /></Field>
                </>
              )}

              {tab === "delivery" && (
                <>
                  <UploadRow
                    label="Cover image"
                    hint="PNG / JPG / WebP — uploaded straight to Supabase (public)"
                    accept=".png,.jpg,.jpeg,.webp,.gif,.avif"
                    kind="image"
                    current={e.image || ""}
                    onDone={(url) => set("image", url)}
                  />
                  <GalleryUpload
                    value={e.gallery || ""}
                    onChange={(json) => set("gallery", json)}
                  />
                  <UploadRow
                    label="Delivery file"
                    hint={e.ctaType === "access" ? "Access products: paste the destination URL below instead." : "PDF / ZIP — uploaded straight to Supabase (private). Buyers download it after payment."}
                    accept=".pdf,.zip,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp"
                    kind="delivery"
                    current={e.filePath || ""}
                    onDone={(path, name) => { set("filePath", path); if (name && !e.fileName) set("fileName", name); }}
                  />
                  <Field label="Delivery file / access URL" hint="Buy products: storage path or Google Drive link. Access products: the URL the Access button opens."><input className={inputCls} value={e.filePath || ""} onChange={(ev) => set("filePath", ev.target.value)} placeholder="products/1699…-ab12cd.pdf" /></Field>
                  <Field label="File name" hint="Shown to buyers"><input className={inputCls} value={e.fileName || ""} onChange={(ev) => set("fileName", ev.target.value)} /></Field>
                  <Field label="Related product slugs" hint="Comma-separated — shown as 'You may also like'"><input className={inputCls} value={e.relatedSlugs || ""} onChange={(ev) => set("relatedSlugs", ev.target.value)} /></Field>
                  <Field label="Order bump slug" hint="Optional add-on offered at checkout"><input className={inputCls} value={e.bumpSlug || ""} onChange={(ev) => set("bumpSlug", ev.target.value)} /></Field>
                </>
              )}

              {tab === "marketing" && (
                <>
                  <p className="rounded-xl border border-amber-300/20 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-100/80">
                    Persuasion hooks — shown on the product landing page. Keep every note <b>true</b>: honest scarcity and
                    real social proof convert; fake ones destroy trust.
                  </p>
                  <Field label="Urgency note" hint="Scarcity hook — amber strip near the price. Example: 'Launch price — goes up after launch week.'"><input className={inputCls} value={e.urgencyNote || ""} onChange={(ev) => set("urgencyNote", ev.target.value)} /></Field>
                  <Field label="Social proof note" hint="Shown under the price. Example: 'Trusted by 4,200+ parents and teachers.'"><input className={inputCls} value={e.socialProofNote || ""} onChange={(ev) => set("socialProofNote", ev.target.value)} /></Field>
                  <Field label="Guarantee note" hint="Risk reversal — highlighted in the buy card. Example: 'File broken? We fix or replace it within 12 hours.'"><input className={inputCls} value={e.guaranteeNote || ""} onChange={(ev) => set("guaranteeNote", ev.target.value)} /></Field>
                  <p className="text-xs text-white/40">Bonus hooks already automatic: strikethrough price anchoring, savings badge, "X sold" counter, instant-access microcopy under the CTA, and the sticky mobile buy bar.</p>
                </>
              )}

              {tab === "seo" && (
                <>
                  <Field label="SEO title"><input className={inputCls} value={e.seoTitle || ""} onChange={(ev) => set("seoTitle", ev.target.value)} /></Field>
                  <Field label="SEO description"><textarea rows={3} className={inputCls} value={e.seoDescription || ""} onChange={(ev) => set("seoDescription", ev.target.value)} /></Field>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-amber-300/30 bg-[#0A0A12] px-5 py-3 text-sm font-semibold text-amber-200 shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}