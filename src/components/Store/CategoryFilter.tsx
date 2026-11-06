export function CategoryFilter({
  categories,
  selected,
  onChange,
}: {
  categories: { category: string; count: number }[];
  selected: string | null;
  onChange: (cat: string | null) => void;
}) {
  return (
    <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-2">
      <button
        onClick={() => handleChange(null)}
        className={`rounded-full px-3 py-1 text-xs font-medium transition ${
          !selected ? "bg-amber-400 text-slate-900" : "bg-black/30 text-amber-200/70"
        }`}
      >
        All
      </button>
      {categories.map(c => (
        <button
          key={c.category}
          onClick={() => handleChange(c.category)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${
            selected === c.category ? "bg-amber-400 text-slate-900" : "bg-black/30 text-amber-200/70"
          }`}
        >
          {c.category} ({c.count})
        </button>
      ))}
    </div>
  );
}

export function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <input
        type="text"
        placeholder="Search products..."
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full rounded-xl border border-amber-300/20 bg-black/30 px-4 py-2.5 pr-12 text-amber-100 placeholder-amber-300/60 focus:border-amber-400/40 focus:ring-2 focus:ring-amber-400/20 outline-none"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl">🔍</span>
    </div>
  );
}