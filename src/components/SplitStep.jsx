import { useState } from 'react';
import { CircleCheck, Minus, Plus, SlidersHorizontal, UserPlus, Users } from 'lucide-react';
import Avatar from './Avatar';
import { formatKobo, isAssigned, splitBill, splitItem, toKobo } from '../utils/calculations';
import { newPerson } from '../utils/bill';
import './SplitStep.css';

const MAX_PEOPLE = 30;
const EVERYONE = 'everyone';

const setUnits = (item, id, units) => {
  const shares = { ...item.shares };
  if (units > 0) shares[id] = units;
  else delete shares[id];
  return { ...item, shares };
};

const SplitStep = ({ bill, update, onBack, onNext }) => {
  const { people, items } = bill;
  const [name, setName] = useState('');
  const [selected, setSelected] = useState(null);
  const [openItem, setOpenItem] = useState(null);
  const [renaming, setRenaming] = useState(null);

  const active = selected === EVERYONE || people.some((p) => p.id === selected) ? selected : people[0]?.id ?? null;
  const person = people.find((p) => p.id === active);
  const { people: rows, unassigned } = splitBill(bill);
  const taken = (value, exceptId) => people.some((p) => p.id !== exceptId && p.name.trim().toLowerCase() === value.trim().toLowerCase());
  const duplicate = name.trim() !== '' && taken(name);

  const addPerson = (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean || duplicate || people.length >= MAX_PEOPLE) return;
    const color = people.reduce((max, p) => Math.max(max, p.color), -1) + 1;
    update({ people: [...people, newPerson(clean, color)] });
    setName('');
  };

  const removePerson = (id) => {
    update((prev) => ({
      people: prev.people.filter((p) => p.id !== id),
      items: prev.items.map((item) => setUnits(item, id, 0)),
      payerId: prev.payerId === id ? null : prev.payerId,
    }));
    setRenaming(null);
  };

  const saveName = (e) => {
    e.preventDefault();
    const clean = renaming.trim();
    if (!clean || taken(clean, active)) return;
    update({ people: people.map((p) => (p.id === active ? { ...p, name: clean } : p)) });
    setRenaming(null);
  };

  const pick = (id) => {
    setSelected(id);
    setRenaming(null);
  };

  const changeItem = (id, change) => update((prev) => ({ items: prev.items.map((item) => (item.id === id ? change(item) : item)) }));
  const everyone = () => Object.fromEntries(people.map((p) => [p.id, 1]));
  const hasActive = (item) => (active === EVERYONE ? people.every((p) => item.shares[p.id]) : Boolean(item.shares[active]));

  const tapItem = (id) => changeItem(id, (item) => {
    if (active === EVERYONE) return { ...item, shares: hasActive(item) ? {} : everyone() };
    return setUnits(item, active, item.shares[active] ? 0 : 1);
  });

  const shareRest = () => update((prev) => ({
    items: prev.items.map((item) => (isAssigned(item) ? item : { ...item, shares: everyone() })),
  }));

  const ready = people.length >= 2 && unassigned.length === 0;

  return (
    <div className="step">
      <h1 className="page-title">Who had what?</h1>

      <section className="card">
        <form className="add-person" onSubmit={addPerson}>
          <input type="text" value={name} maxLength={30} placeholder={people.length ? 'Add another person' : 'Type a name, e.g. Tolu'} aria-label="Person’s name" autoComplete="off" onChange={(e) => setName(e.target.value)} />
          <button type="submit" className="btn-primary" disabled={!name.trim() || duplicate || people.length >= MAX_PEOPLE}><UserPlus size={18} /> Add</button>
        </form>
        {duplicate && <p className="field-error">{name.trim()} is already on this bill. Add a surname or initial.</p>}
        {people.length < 2 && <p className="muted">Add at least two people, including yourself.</p>}
      </section>

      {people.length > 0 && (
        <>
          <div className="people-bar">
            <div className="people-chips" role="group" aria-label="Choose who you are tapping for">
              {rows.map((row) => (
                <button key={row.id} type="button" className={`chip ${active === row.id ? 'active' : ''}`} aria-pressed={active === row.id} onClick={() => pick(row.id)}>
                  <Avatar person={row} />
                  <span className="chip-text"><strong>{row.name}</strong><small>{formatKobo(row.subtotal)}</small></span>
                </button>
              ))}
              {people.length > 1 && (
                <button type="button" className={`chip ${active === EVERYONE ? 'active' : ''}`} aria-pressed={active === EVERYONE} onClick={() => pick(EVERYONE)}>
                  <span className="avatar avatar-all"><Users size={16} /></span>
                  <span className="chip-text"><strong>Everyone</strong><small>Shared</small></span>
                </button>
              )}
            </div>
            <div className="people-hint">
              {renaming === null ? (
                <>
                  <span>{person ? <>Tap everything <strong>{person.name}</strong> had</> : 'Tap anything everyone shared'}</span>
                  {person && <button type="button" className="btn-link" onClick={() => setRenaming(person.name)}>Edit</button>}
                </>
              ) : (
                <form onSubmit={saveName}>
                  <input type="text" value={renaming} maxLength={30} aria-label="New name" autoFocus onChange={(e) => setRenaming(e.target.value)} />
                  <button type="submit" className="btn-small" disabled={!renaming.trim() || taken(renaming, active)}>Save</button>
                  <button type="button" className="btn-link danger" onClick={() => removePerson(active)}>Remove</button>
                </form>
              )}
            </div>
          </div>

          <ul className="split-items">
            {items.map((item) => {
              const amounts = splitItem(item);
              const open = openItem === item.id;
              return (
                <li key={item.id} className={`${hasActive(item) ? 'mine' : ''} ${isAssigned(item) ? '' : 'free'}`}>
                  <div className="split-row">
                    <button type="button" className="split-main" aria-pressed={hasActive(item)} onClick={() => tapItem(item.id)}>
                      <span className="split-name">{item.qty > 1 && <b>{item.qty} × </b>}{item.name}</span>
                      <span className="split-price">{formatKobo(toKobo(item.price))}</span>
                      <span className="split-who">
                        {isAssigned(item)
                          ? people.filter((p) => item.shares[p.id]).map((p) => <Avatar key={p.id} person={p} units={item.shares[p.id]} />)
                          : <em>Nobody yet</em>}
                      </span>
                    </button>
                    <button type="button" className="icon-button" aria-expanded={open} aria-label={`Split ${item.name} unevenly`} onClick={() => setOpenItem(open ? null : item.id)}><SlidersHorizontal size={18} /></button>
                  </div>
                  {open && (
                    <div className="uneven">
                      <p>Someone had more? Give them more shares.</p>
                      {people.map((p) => {
                        const units = item.shares[p.id] || 0;
                        return (
                          <div key={p.id} className="uneven-row">
                            <Avatar person={p} />
                            <span>{p.name}</span>
                            <small>{units ? formatKobo(amounts[p.id]) : ''}</small>
                            <button type="button" className="icon-button" disabled={units === 0} aria-label={`Fewer for ${p.name}`} onClick={() => changeItem(item.id, (i) => setUnits(i, p.id, units - 1))}><Minus size={16} /></button>
                            <b>{units}</b>
                            <button type="button" className="icon-button" disabled={units >= 99} aria-label={`More for ${p.name}`} onClick={() => changeItem(item.id, (i) => setUnits(i, p.id, units + 1))}><Plus size={16} /></button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {people.length >= 2 && (unassigned.length > 0 ? (
        <div className="notice notice-warn">
          <span><strong>{unassigned.length} item{unassigned.length === 1 ? '' : 's'}</strong> still with nobody.</span>
          <button type="button" className="btn-small" onClick={shareRest}>Share with everyone</button>
        </div>
      ) : (
        <p className="notice notice-good"><CircleCheck size={18} /> Every item has an owner.</p>
      ))}

      <div className="step-actions two">
        <button type="button" className="btn-outline" onClick={onBack}>Back</button>
        <button type="button" className="btn-primary" disabled={!ready} onClick={onNext}>See who owes what</button>
      </div>
    </div>
  );
};

export default SplitStep;
