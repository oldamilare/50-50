import { useRef, useState } from 'react';
import { ClipboardList, Image, MessageCircle, Printer } from 'lucide-react';
import Avatar from './Avatar';
import { accountKey, emptyAccount } from '../utils/bill';
import { formatKobo, splitBill } from '../utils/calculations';
import { copyText, extrasLabel, groupMessage, personMessage, whatsappLink } from '../utils/share';
import './ResultStep.css';

const ResultStep = ({ bill, update, accounts, setAccounts, onBack, onReset }) => {
  const captureRef = useRef(null);
  const [status, setStatus] = useState('');
  const { totals, people: rows } = splitBill(bill);
  const payer = bill.people.find((p) => p.id === bill.payerId) || null;
  const account = (payer && accounts[accountKey(payer)]) || emptyAccount();
  const context = { title: bill.title.trim(), payer, account };
  const message = groupMessage({ ...context, rows, total: totals.total });
  const owed = payer ? totals.total - rows.find((r) => r.id === payer.id).total : 0;

  const say = (text) => {
    setStatus(text);
    setTimeout(() => setStatus((now) => (now === text ? '' : now)), 3000);
  };

  const copy = async () => say(await copyText(message) ? 'Copied. Paste it anywhere.' : 'Copying was blocked by this browser. Use WhatsApp instead.');

  const saveImage = async () => {
    say('Making the image…');
    try {
      const { default: html2canvas } = await import('html2canvas');
      const canvas = await html2canvas(captureRef.current, { backgroundColor: '#f8f9fc', scale: 2 });
      const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/png'); });
      const file = new File([blob], '50-50-bill.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ files: [file] });
      } else {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      }
      setStatus('');
    } catch (error) {
      if (error.name === 'AbortError') setStatus('');
      else say('The image couldn’t be made. Copy the text instead.');
    }
  };

  const editAccount = (key, max) => (e) => setAccounts({
    ...accounts,
    [accountKey(payer)]: { ...account, [key]: e.target.value.slice(0, max) },
  });

  return (
    <div className="step result-step">
      <h1 className="page-title">Who owes what</h1>

      <section className="card no-print">
        <h2 className="section-title first">Who paid the bill?</h2>
        <div className="payer-chips">
          {bill.people.map((p) => (
            <button key={p.id} type="button" className={`chip ${payer?.id === p.id ? 'active' : ''}`} aria-pressed={payer?.id === p.id} onClick={() => update({ payerId: payer?.id === p.id ? null : p.id })}>
              <Avatar person={p} /><strong>{p.name}</strong>
            </button>
          ))}
        </div>
        {payer && (
          <div className="account">
            <p className="muted">Add {payer.name}’s account so it goes out with each message (optional).</p>
            <div className="account-fields">
              <input type="text" value={account.bank} placeholder="Bank" aria-label="Bank" autoComplete="off" onChange={editAccount('bank', 40)} />
              <input type="text" inputMode="numeric" value={account.number} placeholder="Account number" aria-label="Account number" autoComplete="off" onChange={editAccount('number', 20)} />
              <input type="text" value={account.name} placeholder="Account name" aria-label="Account name" autoComplete="off" onChange={editAccount('name', 60)} />
            </div>
          </div>
        )}
      </section>

      <div ref={captureRef} className="result-capture">
        <div className="total-card">
          <span>{bill.title.trim() || 'Bill total'}</span>
          <strong>{formatKobo(totals.total)}</strong>
          {payer && <small>{payer.name} paid and should get back {formatKobo(owed)}</small>}
        </div>

        {rows.map((row) => {
          const paid = payer?.id === row.id;
          return (
            <article key={row.id} className="card person-card">
              <header>
                <Avatar person={row} />
                <div>
                  <h2>{row.name}</h2>
                  <span>{paid ? 'Paid. Own share' : payer ? `Owes ${payer.name}` : 'Share'}</span>
                </div>
                <strong className={paid ? 'settled' : ''}>{formatKobo(row.total)}</strong>
              </header>
              {row.items.length === 0 ? <p className="muted">Had nothing on this bill.</p> : (
                <ul>
                  {row.items.map((item) => (
                    <li key={item.id}>
                      <span>{item.name}{item.sharedBy > 1 && <small> {item.units === item.sharedBy ? `shared by ${item.sharedBy}` : `${item.mine} of ${item.units} shares`}</small>}</span>
                      <span>{formatKobo(item.amount)}</span>
                    </li>
                  ))}
                  {extrasLabel(row) && <li className="extras-line"><span>{extrasLabel(row)}</span><span>{formatKobo(row.extras)}</span></li>}
                </ul>
              )}
              {!paid && row.items.length > 0 && (
                <a className="btn-whatsapp small no-print" data-html2canvas-ignore href={whatsappLink(personMessage(row, context))} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={16} /> Send to {row.name}
                </a>
              )}
            </article>
          );
        })}
      </div>

      <div className="share-actions no-print">
        <a className="btn-whatsapp" href={whatsappLink(message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={20} /> Send to the group</a>
        <div className="share-row">
          <button type="button" className="btn-soft" onClick={copy}><ClipboardList size={18} /> Copy</button>
          <button type="button" className="btn-soft" onClick={saveImage}><Image size={18} /> Image</button>
          <button type="button" className="btn-soft" onClick={() => window.print()}><Printer size={18} /> Print</button>
        </div>
        <p className="share-status" role="status">{status}</p>
      </div>

      <div className="step-actions two no-print">
        <button type="button" className="btn-outline" onClick={onBack}>Back</button>
        <button type="button" className="btn-outline" onClick={onReset}>New bill</button>
      </div>
    </div>
  );
};

export default ResultStep;
