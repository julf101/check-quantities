import React, { useEffect, useRef, useState } from 'react';
import { COLOR_FAMILIES, FACET_KEYS, GENDERS, ORDERABLE_SEASON, isLetterSize, valueLabel } from '../utils.js';
import { useI18n } from '../i18n/index.jsx';

const pill = (active, disabled) =>
  `px-3 py-1.5 rounded-full text-sm border transition ${
    active ? 'bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900 border-gray-800 dark:border-gray-200' : 'bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700'
  } ${disabled ? 'opacity-40 pointer-events-none' : ''}`;

function Dropdown({ label, entries, selected = [], onToggle, format }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);

  if (!entries.length && !selected.length) return null;
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`px-3 py-1.5 rounded-lg text-sm border bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 ${selected.length ? 'border-gray-800 dark:border-gray-200 font-medium' : ''}`}
      >
        {label}{selected.length > 0 && ` (${selected.length})`} ▾
      </button>
      {open && (
        <div role="group" aria-label={label} className={`absolute z-20 mt-1 w-64 max-h-72 overflow-y-auto bg-white dark:bg-gray-800 border rounded-lg shadow-lg p-2`}>
          {entries.map(({ value, count }) => (
            <label key={value} className="flex items-center gap-2 px-2 py-1 text-sm rounded hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer">
              <input type="checkbox" checked={selected.includes(value)} onChange={() => onToggle(value)} />
              <span className="flex-1">{format ? format(value) : value}</span>
              <span className="text-gray-400 dark:text-gray-500">{count}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

export default function FilterBar({ facets, selected, onToggle, onClear }) {
  const i18n = useI18n();
  const { t } = i18n;
  const [mobileOpen, setMobileOpen] = useState(false);
  const f = (key) => facets?.[key] || [];
  const sel = (key) => selected[key] || [];
  const activeCount = FACET_KEYS.reduce((n, k) => n + sel(k).length, 0);

  const genderCount = (v) => f('gender').find((e) => e.value === v)?.count || 0;

  const letterSizes = f('size').filter((e) => isLetterSize(e.value));
  const otherSizes = f('size').filter((e) => !isLetterSize(e.value));
  const colorEntries = f('color');

  return (
    <section aria-label={t('filters.title')} className="mb-6">
      <button
        type="button"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-expanded={mobileOpen}
        className="md:hidden w-full mb-3 px-4 py-2 bg-white dark:bg-gray-800 border rounded-lg text-left"
      >
        {t('filters.title')}{activeCount > 0 && ` (${activeCount})`} {mobileOpen ? '▴' : '▾'}
      </button>

      <div className={`${mobileOpen ? 'block' : 'hidden'} md:block space-y-3`}>
        {/* quick choices */}
        <div className="flex flex-wrap items-center gap-2">
          {GENDERS.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={sel('gender').includes(g)}
              onClick={() => onToggle('gender', g)}
              className={pill(sel('gender').includes(g), genderCount(g) === 0 && !sel('gender').includes(g))}
            >
              {valueLabel('gender', g, i18n)} <span className="opacity-60">{genderCount(g)}</span>
            </button>
          ))}
        </div>

        {/* dropdowns for the longer lists */}
        <div className="flex flex-wrap items-center gap-2">
          {['categoryGroup', 'category', 'collection'].map((key) => (
            <Dropdown
              key={key}
              label={t(`filter.${key}`)}
              entries={f(key)}
              selected={sel(key)}
              onToggle={(v) => onToggle(key, v)}
              format={(v) => valueLabel(key, v, i18n)}
            />
          ))}
          <Dropdown
            label={t('filter.footwearSize')}
            entries={otherSizes}
            selected={sel('size').filter((v) => !isLetterSize(v))}
            onToggle={(v) => onToggle('size', v)}
            format={(v) => valueLabel('size', v, i18n)}
          />
          {/* only FW26 can be ordered for now: it is pre-selected, with a note */}
          <Dropdown
            label={t('filter.season')}
            entries={f('season')}
            selected={sel('season')}
            onToggle={(v) => onToggle('season', v)}
            format={(v) => valueLabel('season', v, i18n)}
          />
          <span className="text-xs text-amber-700 dark:text-amber-400" role="note">{t('filters.orderableNote', { season: ORDERABLE_SEASON })}</span>
        </div>

        {/* colors */}
        {colorEntries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('filter.color')}>
            <span className="text-sm text-gray-600 dark:text-gray-300 mr-1">{t('filter.color')}</span>
            {colorEntries.map(({ value, count }) => {
              const hex = COLOR_FAMILIES[value] || COLOR_FAMILIES.OTHER;
              const name = valueLabel('color', value, i18n);
              const on = sel('color').includes(value);
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${name} (${count})`}
                  title={`${name} (${count})`}
                  onClick={() => onToggle('color', value)}
                  className={`w-7 h-7 rounded-full border ${on ? 'ring-2 ring-offset-2 ring-blue-500' : ''}`}
                  style={{ backgroundColor: hex }}
                />
              );
            })}
          </div>
        )}

        {/* sizes */}
        {letterSizes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('filter.size')}>
            <span className="text-sm text-gray-600 dark:text-gray-300 mr-1">{t('filter.size')}</span>
            {letterSizes.map(({ value, count }) => (
              <button
                key={value}
                type="button"
                aria-pressed={sel('size').includes(value)}
                title={`${count} articles`}
                onClick={() => onToggle('size', value)}
                className={`min-w-[2.5rem] ${pill(sel('size').includes(value))}`}
              >
                {value}
              </button>
            ))}
          </div>
        )}

        {/* active filters */}
        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1" aria-label={t('filters.active')}>
            {FACET_KEYS.flatMap((key) =>
              sel(key).map((value) => (
                <button
                  key={`${key}:${value}`}
                  type="button"
                  onClick={() => onToggle(key, value)}
                  aria-label={t('filters.remove', { value: valueLabel(key, value, i18n) })}
                  className="px-2.5 py-1 text-xs rounded-full bg-blue-50 dark:bg-blue-900/40 border border-blue-200 dark:border-blue-700 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60"
                >
                  {valueLabel(key, value, i18n)} ×
                </button>
              ))
            )}
            <button type="button" onClick={onClear} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
              {t('filters.reset')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
