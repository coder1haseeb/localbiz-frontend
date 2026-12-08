import cities from '@/lib/pakistanCities.json';

export default function PakistanCityInput({ id, ...props }) {
  return (
    <>
      <input
        {...props}
        id={id}
        type="text"
        list={`${id}-cities`}
        autoComplete="address-level2"
        placeholder="Search your city in Pakistan"
      />
      <datalist id={`${id}-cities`}>
        {cities.map((city) => <option key={city} value={city} />)}
      </datalist>
      <small className="block mt-1 text-xs text-on-surface-variant">
        City data: <a href="https://github.com/dr5hn/countries-states-cities-database" target="_blank" rel="noreferrer" className="underline">Countries States Cities Database</a> (ODbL).
      </small>
    </>
  );
}
