export default function CartStoreGroup({ id, name, selected, onSelect, total, children }) {
  return <section className={`space-y-3 rounded-xl border-2 p-4 ${selected ? 'border-[#31543d]' : 'border-slate-200'}`}>
    <label className="flex cursor-pointer flex-wrap items-center gap-3 rounded-lg bg-white p-3">
      <input type="radio" name="checkout-store" checked={selected} disabled={!id} onChange={onSelect} />
      <span className="min-w-0 flex-1 font-bold">{name}</span>
      <strong className="text-[#31543d]">Rs. {total.toLocaleString()}</strong>
    </label>
    {children}
  </section>;
}
