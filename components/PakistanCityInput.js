'use client';
import { useRef, useState } from 'react';
import cities from '@/lib/pakistanCities.json';

export default function PakistanCityInput({ id, value, onChange, ...props }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const matches = cities.filter(city => city.toLowerCase().includes((value || '').trim().toLowerCase()));
  function select(city) {
    onChange({ target: { name: props.name, value: city } });
    setOpen(false);
    setActive(-1);
  }
  return (
    <>
      <div className="relative" onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <input
        {...props}
        ref={input}
        id={id}
        value={value}
        onChange={event => { onChange(event); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onKeyDown={event => {
          if (event.key === 'Escape') { setOpen(false); return; }
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setOpen(true);
            const next = Math.max(0, Math.min(matches.length - 1, active + (event.key === 'ArrowDown' ? 1 : -1)));
            setActive(next);
            document.getElementById(`${id}-option-${next}`)?.scrollIntoView({ block: 'nearest' });
          }
          if (event.key === 'Enter' && open && active >= 0 && matches[active]) {
            event.preventDefault();
            select(matches[active]);
          }
        }}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={`${id}-cities`}
        aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
        autoComplete="off"
        placeholder="Search your city in Pakistan"
      />
      <button type="button" aria-label="Toggle cities" aria-expanded={open}
        className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center text-outline"
        onMouseDown={event => event.preventDefault()}
        onClick={() => { input.current?.focus(); setOpen(!open); }}>
        <span className="material-symbols-outlined">expand_more</span>
      </button>
      {open && <ul id={`${id}-cities`} role="listbox" aria-label="Pakistan cities"
        className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-outline-variant bg-white py-1 shadow-lg">
        {matches.map((city, index) => <li key={city} id={`${id}-option-${index}`} role="option"
          aria-selected={active === index}
          className={`cursor-pointer px-4 py-2 text-sm text-on-surface hover:bg-surface-container-low ${active === index ? 'bg-surface-container-low' : ''}`}
          onMouseDown={event => event.preventDefault()} onClick={() => select(city)}>{city}</li>)}
        {!matches.length && <li className="px-4 py-2 text-sm text-on-surface-variant">No matching city. You can enter your city manually.</li>}
      </ul>}
      </div>
      <small className="block mt-1 text-xs text-on-surface-variant">
        City data: <a href="https://github.com/dr5hn/countries-states-cities-database" target="_blank" rel="noreferrer" className="underline">Countries States Cities Database</a> (ODbL).
      </small>
    </>
  );
}
