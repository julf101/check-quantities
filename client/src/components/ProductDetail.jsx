import React, { useEffect, useState } from 'react';
import { fetchModel } from '../api.js';
import { formatSize, shopSearchUrl, valueLabel } from '../utils.js';
import { useI18n } from '../i18n/index.jsx';
import ProductImage from './ProductImage.jsx';

export function CopyButton({ text, label, title }) {
  const { t } = useI18n();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch { /* clipboard unavailable */ }
  };
  return (
    <button onClick={copy} aria-label={label} title={title} className="text-xs px-2 py-1 border rounded hover:bg-gray-50 dark:hover:bg-gray-700">
      {done ? t('detail.copied') : t('detail.copy')}
    </button>
  );
}

export default function ProductDetail({ code, focus = {}, productUrl = null, onClose }) {
  const i18n = useI18n();
  const { t } = i18n;
  const [model, setModel] = useState(null);
  const [error, setError] = useState(false);
  const [colorCode, setColorCode] = useState(null);

  useEffect(() => {
    let live = true;
    fetchModel(code)
      .then((m) => { if (live) { setModel(m); setColorCode(m.colors.some((c) => c.code === focus.colorCode) ? focus.colorCode : m.colors[0]?.code); } })
      .catch(() => live && setError(true));
    return () => { live = false; };
  }, [code]);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const color = model?.colors.find((c) => c.code === colorCode);

  /** Everything about one size, copied as JSON so it can be pasted into any system. */
  const copyPayload = (size) => {
    const payload = {
      articleName: model.name,
      articleCode: size.materialNumberId,
      articleColour: color.nrf || color.label,
      articleSize: size.size,
      // always present (empty when unknown) so the receiving form can validate the article;
      // only filled when the pasted URL is really about this model
      articleUrl: productUrl && productUrl.includes(model.code) ? productUrl : ''
    };
    return JSON.stringify(payload, null, 2);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-10 flex items-start justify-center overflow-y-auto p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={t('detail.title')}
        className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl my-8 p-6 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} aria-label={t('detail.close')} className="absolute top-3 right-4 text-2xl text-gray-400 dark:text-gray-500 hover:text-gray-700 dark:hover:text-gray-200">×</button>
        {error && <p className="text-red-700 dark:text-red-400">{t('detail.error')}</p>}
        {!model && !error && <p>{t('detail.loading')}</p>}
        {model && color && (
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <ProductImage code={color.imageCode} width={600} alt={`${model.name} ${color.label}`} className="w-full aspect-[4/5] rounded" />
              <div className="flex flex-wrap gap-2 mt-3">
                {model.colors.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => setColorCode(c.code)}
                    aria-pressed={c.code === colorCode}
                    className={`w-16 rounded border-2 overflow-hidden bg-white dark:bg-gray-800 text-center ${c.code === colorCode ? 'border-blue-500' : 'border-transparent'}`}
                    title={c.label}
                  >
                    <ProductImage code={c.imageCode} width={120} alt={c.label} className="w-full aspect-[4/5]" />
                    <span className="block text-xs py-0.5">{c.total}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold">{model.name}</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{valueLabel('gender', model.gender, i18n)} · {valueLabel('categoryGroup', model.categoryGroup, i18n)} / {valueLabel('category', model.category, i18n)} · {model.season}</p>
              <p className="text-sm">{t('detail.color')} : <strong>{color.label}</strong> <span className="text-gray-400 dark:text-gray-500">({color.code})</span></p>
              <p className="text-sm mb-4">
                {t('detail.colorStock')} : <strong className="text-green-700 dark:text-green-400">{color.total}</strong>
                {model.colors.length > 1 && <span className="text-gray-500 dark:text-gray-400"> · {t('detail.modelTotal', { count: model.colors.length })} : {model.total}</span>}
              </p>
              <p className="text-sm mb-4">
                <a
                  href={productUrl && productUrl.includes(model.code) ? productUrl : shopSearchUrl(model.code)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 hover:underline"
                >
                  {t('detail.shopLink')} ↗
                </a>
              </p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500 dark:text-gray-400 border-b">
                    <th className="py-1">{t('detail.size')}</th><th>{t('detail.stock')}</th><th>{t('detail.material')}</th><th />
                  </tr>
                </thead>
                <tbody>
                  {color.sizes.map((s) => (
                    <tr key={s.materialNumberId} className={`border-b last:border-0 ${s.materialNumberId === focus.materialNumberId ? 'bg-yellow-100 dark:bg-yellow-900/40' : ''}`}>
                      <td className="py-2 font-medium">{formatSize(s.size)}</td>
                      <td>{s.quantity}</td>
                      <td className="font-mono text-xs">{s.materialNumberId}</td>
                      <td className="text-right">
                        <CopyButton text={copyPayload(s)} label={t('detail.copyAria', { id: s.materialNumberId })} title={t('detail.copyTitle')} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

            </div>
          </div>
        )}
      </div>
    </div>
  );
}
