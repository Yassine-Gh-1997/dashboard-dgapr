function SearchBar({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative flex-1 max-w-sm">
      <svg className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-green-400/40 pointer-events-none"
           viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd"
          d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
          clipRule="evenodd" />
      </svg>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="بحث في البيانات…"
        className="w-full rounded-xl border border-green-700/30 bg-white/5 py-2.5 pr-9 pl-4
                   text-sm text-white placeholder-white/25 outline-none backdrop-blur-sm
                   transition-all focus:border-green-500/50 focus:ring-1 focus:ring-green-500/20"
      />
      {value && (
        <button onClick={() => onChange("")}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25
                     hover:text-white/60 transition-colors">
          ×
        </button>
      )}
    </div>
  );
}
export {
SearchBar
};
