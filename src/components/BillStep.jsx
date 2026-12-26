import { useRef, useState } from 'react';
import { Camera, CircleAlert, CircleCheck, ClipboardPaste, Image, Plus, X } from 'lucide-react';
import Modal from './Modal';
import PhotoButton from './PhotoButton';
import { billTotals, CURRENCY, formatKobo, parseMoney, toKobo } from '../utils/calculations';
import { newItem } from '../utils/bill';
import { parseText } from '../utils/receiptParser';
import './BillStep.css';

const EXTRAS = [
  ['tax', 'VAT / tax'],
  ['service', 'Service charge'],
  ['tip', 'Tip'],
  ['discount', 'Discount'],
];

const PROGRESS = {
  loading: 'Getting the scanner ready…',
  reading: 'Reading your receipt…',
  retrying: 'Hard to read. Taking a closer look…',
};

const cleanNumber = (value) => value.replace(/[^\d.,]/g, '').slice(0, 14);

const ScanCard = ({ scan, onPaste, hasItems }) => (
  <section className="card scan-card" aria-live="polite">
    {scan.busy ? (
      <div className="scan-progress">
        {scan.photo && <img src={scan.photo} alt="" />}
        <div>
          <strong>{PROGRESS[scan.status]}</strong>
          <p>{scan.status === 'loading'
            ? 'The first scan downloads about 14 MB. After that it’s much quicker.'
            : 'This can take a few seconds. The photo stays on your device.'}</p>
          <div className="scan-bar"><span /></div>
          <button type="button" className="btn-link" onClick={scan.clear}>Cancel</button>
        </div>
      </div>
    ) : (
      <>
        {scan.status === 'error' && <p className="notice notice-warn"><CircleAlert size={18} /> {scan.error}</p>}
        {scan.unclear && (
          <div className="notice notice-warn">
            <CircleAlert size={18} />
            <span>That photo was hard to read, so check every line. For a better result, lay the receipt flat, use good light and fill the screen with it.</span>
          </div>
        )}
        {scan.noTotal && !scan.unclear && (
          <div className="notice notice-warn">
            <CircleAlert size={18} />
            <span>I couldn’t find a clear total on that receipt, so I can’t check the prices for you. Compare them with the paper.</span>
          </div>
        )}
        <div className="scan-buttons">
          <PhotoButton camera className="btn-soft" onPhoto={scan.start}><Camera size={18} /> {hasItems ? 'Scan another' : 'Snap receipt'}</PhotoButton>
          <PhotoButton className="btn-soft" onPhoto={scan.start}><Image size={18} /> Upload</PhotoButton>
          <button type="button" className="btn-soft" onClick={onPaste}><ClipboardPaste size={18} /> Paste text</button>
        </div>
        {scan.status === 'done' && scan.photo && (
          <details className="scan-photo">
            <summary>Compare with your photo</summary>
            <img src={scan.photo} alt="The receipt you scanned" />
          </details>
        )}
      </>
    )}
  </section>
);

const PasteModal = ({ onClose, onReceipt }) => {
  const [value, setValue] = useState('');
  const [failed, setFailed] = useState(false);

  const submit = () => {
    const receipt = parseText(value);
    if (receipt.items.length === 0) { setFailed(true); return; }
    onClose();
    onReceipt(receipt);
  };

  return (
    <Modal title="Paste the receipt text" onClose={onClose}>
      <p className="modal-desc">Copy the text with Google Lens or your phone’s camera, or paste a list from WhatsApp. One item per line.</p>
      <textarea
        rows={7}
        value={value}
        onChange={(e) => { setValue(e.target.value); setFailed(false); }}
        placeholder={'Jollof rice 5,000\n2 x Coke 1,400\nVAT 480'}
        aria-label="Receipt text"
      />
      {failed && <p className="field-error">I couldn’t find any prices. Put each item on its own line with its price at the end.</p>}
      <div className="modal-actions">
        <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-primary" onClick={submit} disabled={!value.trim()}>Add items</button>
      </div>
    </Modal>
  );
};

const BillStep = ({ bill, update, scan, onReceipt, onBack, onNext }) => {
  const [pasting, setPasting] = useState(false);
  const listRef = useRef(null);
  const { items, extras, printedTotal } = bill;
  const totals = billTotals(items, extras);
  const difference = printedTotal === null ? 0 : totals.total - toKobo(printedTotal);
  const complete = (item) => item.name.trim() && toKobo(item.price) > 0;
  const incomplete = items.filter((item) => !complete(item)).length;

  const editItem = (id, patch) => update((prev) => ({
    items: prev.items.map((item) => (item.id === id ? { ...item, check: false, ...patch } : item)),
  }));
  const removeItem = (id) => update((prev) => ({ items: prev.items.filter((item) => item.id !== id) }));
  const editExtra = (key, patch) => update((prev) => ({ extras: { ...prev.extras, [key]: { ...prev.extras[key], ...patch } } }));

  const addItem = () => {
    update((prev) => ({ items: [...prev.items, newItem()] }));
    requestAnimationFrame(() => listRef.current?.querySelector('li:last-child .item-name')?.focus());
  };

  const tidyPrice = (item) => {
    const value = parseMoney(item.price);
    if (item.price && value > 0) editItem(item.id, { price: value.toLocaleString('en-NG', { maximumFractionDigits: 2 }) });
  };

  return (
    <div className="step">
      <h1 className="page-title">What’s on the bill?</h1>
      <ScanCard scan={scan} hasItems={items.length > 0} onPaste={() => setPasting(true)} />

      <section className="card">
        <label className="field">
          <span>Bill name (optional)</span>
          <input type="text" value={bill.title} maxLength={100} placeholder="e.g. Dinner at Chicken Republic" autoComplete="off" onChange={(e) => update({ title: e.target.value })} />
        </label>

        <h2 className="section-title">Items</h2>
        {items.length === 0 && <p className="muted">Nothing here yet. Snap a receipt above or add items yourself.</p>}
        <ul className="item-rows" ref={listRef}>
          {items.map((item) => (
            <li key={item.id} className={item.check ? 'needs-check' : ''}>
              <div className="item-row">
                <input type="text" className="item-name" value={item.name} maxLength={60} placeholder="Item" aria-label="Item name" autoComplete="off" onChange={(e) => editItem(item.id, { name: e.target.value })} />
                <div className="money-input">
                  <span>{CURRENCY}</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={item.price}
                    placeholder="0"
                    aria-label={`Price of ${item.name || 'item'}`}
                    onChange={(e) => editItem(item.id, { price: cleanNumber(e.target.value) })}
                    onBlur={() => tidyPrice(item)}
                    onKeyDown={(e) => { if (e.key === 'Enter') addItem(); }}
                  />
                </div>
                <button type="button" className="icon-button" onClick={() => removeItem(item.id)} aria-label={`Remove ${item.name || 'item'}`}><X size={18} /></button>
              </div>
              {(item.check || item.qty > 1) && (
                <p className="item-note">
                  {item.qty > 1 && <span>{item.qty} × {formatKobo(Math.round(toKobo(item.price) / item.qty))}</span>}
                  {item.check && (
                    <button type="button" className="check-note" onClick={() => editItem(item.id, {})}><CircleAlert size={14} /> Check this one. Tap if it’s right</button>
                  )}
                </p>
              )}
            </li>
          ))}
        </ul>
        <button type="button" className="btn-dashed" onClick={addItem}><Plus size={18} /> Add item</button>

        <h2 className="section-title">Extras</h2>
        <div className="extras-grid">
          {EXTRAS.map(([key, label]) => (
            <div key={key} className="extra">
              <label htmlFor={`extra-${key}`}>{label}</label>
              <div className="extra-input">
                <input id={`extra-${key}`} type="text" inputMode="decimal" placeholder="0" value={extras[key].value} onChange={(e) => editExtra(key, { value: cleanNumber(e.target.value) })} />
                <button
                  type="button"
                  onClick={() => editExtra(key, { mode: extras[key].mode === 'percent' ? 'amount' : 'percent' })}
                  aria-label={`${label} is in ${extras[key].mode === 'percent' ? 'percent. Switch to naira' : 'naira. Switch to percent'}`}
                >
                  <span className={extras[key].mode === 'percent' ? 'on' : ''}>%</span>
                  <span className={extras[key].mode === 'amount' ? 'on' : ''}>{CURRENCY}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {items.length > 0 && (
        <section className="total-card">
          <span>Bill total</span>
          <strong>{formatKobo(totals.total)}</strong>
        </section>
      )}
      {items.length > 0 && printedTotal !== null && (difference === 0 ? (
        <p className="notice notice-good"><CircleCheck size={18} /> This matches the total on the receipt.</p>
      ) : (
        <div className="notice notice-warn">
          <CircleAlert size={18} />
          <span>
            The receipt says {formatKobo(toKobo(printedTotal))}, so this is {formatKobo(Math.abs(difference))} {difference > 0 ? 'too much' : 'short'}. Check the prices and extras.
            {' '}<button type="button" className="btn-link" onClick={() => update({ printedTotal: null })}>Ignore</button>
          </span>
        </div>
      ))}

      {incomplete > 0 && <p className="field-error">{incomplete === 1 ? 'One item needs' : `${incomplete} items need`} a name and price.</p>}
      <div className="step-actions two">
        <button type="button" className="btn-outline" onClick={onBack}>Back</button>
        <button type="button" className="btn-primary" disabled={items.length === 0 || incomplete > 0 || scan.busy} onClick={onNext}>Next: who had what</button>
      </div>

      {pasting && <PasteModal onClose={() => setPasting(false)} onReceipt={onReceipt} />}
    </div>
  );
};

export default BillStep;
