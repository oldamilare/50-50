import { emptyExtras, EXTRA_KEYS, isAssigned, toKobo } from './calculations';

const BILL_KEY = 'ff_bill';
const ACCOUNTS_KEY = 'fifty_accounts';
const INTRO_KEY = 'fifty_intro_seen';
const LEGACY_KEYS = ['ff_currentStep', 'ff_billTitle', 'ff_people', 'ff_items', 'ff_taxPercent', 'ff_servicePercent', 'ff_tipPercent'];

let counter = 0;
export const newId = () => {
  counter += 1;
  return `${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
};

export const newItem = (fields = {}) => ({ id: newId(), name: '', price: '', qty: 1, shares: {}, check: false, ...fields });
export const newPerson = (name, color) => ({ id: newId(), name, color });

export const emptyBill = () => ({
  step: 1,
  title: '',
  people: [],
  items: [],
  extras: emptyExtras(),
  printedTotal: null,
  payerId: null,
});

export const emptyAccount = () => ({ bank: '', number: '', name: '' });

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');

// How far this bill can go: items need names and prices before they can be
// shared out, and every item needs an owner before there is a result.
export const furthestStep = ({ items, people }) => {
  if (items.length === 0 || items.some((i) => !i.name.trim() || toKobo(i.price) <= 0)) return 1;
  return people.length < 2 || items.some((i) => !isAssigned(i)) ? 2 : 3;
};

// Rebuild a bill from storage, dropping anything malformed instead of crashing.
export const cleanBill = (raw) => {
  const bill = emptyBill();
  if (!raw || typeof raw !== 'object') return bill;
  bill.title = text(raw.title, 100);
  bill.people = (Array.isArray(raw.people) ? raw.people : [])
    .filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim())
    .map((p, i) => ({ id: p.id, name: p.name.slice(0, 30), color: Number.isInteger(p.color) ? p.color : i }));
  const ids = new Set(bill.people.map((p) => p.id));
  bill.items = (Array.isArray(raw.items) ? raw.items : [])
    .filter((i) => i && typeof i === 'object')
    .map((i) => newItem({
      name: text(i.name, 60),
      price: typeof i.price === 'number' ? String(i.price) : text(i.price, 14),
      qty: Number.isInteger(i.qty) && i.qty > 0 ? i.qty : 1,
      check: i.check === true,
      shares: Object.fromEntries(Object.entries(i.shares || {})
        .filter(([id, n]) => ids.has(id) && Number.isInteger(n) && n > 0)),
    }));
  EXTRA_KEYS.forEach((key) => {
    const extra = raw.extras?.[key];
    if (extra) bill.extras[key] = { mode: extra.mode === 'amount' ? 'amount' : 'percent', value: text(extra.value, 14) };
  });
  bill.printedTotal = Number.isFinite(raw.printedTotal) ? raw.printedTotal : null;
  bill.payerId = ids.has(raw.payerId) ? raw.payerId : null;
  bill.step = [1, 2, 3].includes(raw.step) ? raw.step : 1;
  bill.step = Math.min(bill.step, furthestStep(bill));
  return bill;
};

// Bills saved by the first version of the app identified people by name.
const readLegacy = () => {
  const people = JSON.parse(localStorage.getItem('ff_people') || '[]').map((name, i) => newPerson(String(name), i));
  const items = JSON.parse(localStorage.getItem('ff_items') || '[]');
  if (items.length === 0) return null;
  const percent = (key) => ({ mode: 'percent', value: localStorage.getItem(key) || '' });
  return cleanBill({
    title: localStorage.getItem('ff_billTitle') || '',
    people,
    items: items.map((i) => ({
      ...i,
      shares: Object.fromEntries(people.filter((p) => i.assignedTo?.includes(p.name)).map((p) => [p.id, 1])),
    })),
    extras: { tax: percent('ff_taxPercent'), service: percent('ff_servicePercent'), tip: percent('ff_tipPercent') },
    step: 2,
  });
};

export const loadBill = () => {
  try {
    const saved = localStorage.getItem(BILL_KEY);
    return saved ? cleanBill(JSON.parse(saved)) : (readLegacy() ?? emptyBill());
  } catch {
    return emptyBill();
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the app still works, it just won't remember.
  }
};

export const saveBill = (bill) => {
  write(BILL_KEY, bill);
  try {
    LEGACY_KEYS.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Same as above.
  }
};

export const introSeen = () => {
  try {
    return localStorage.getItem(INTRO_KEY) !== null;
  } catch {
    return true;
  }
};
export const markIntroSeen = () => write(INTRO_KEY, true);

// Bank details are remembered per person, so one payer's account is never sent
// out on a bill that someone else paid.
export const accountKey = (person) => person.name.trim().toLowerCase();

export const loadAccounts = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {};
    return Object.fromEntries(Object.entries(raw).map(([key, a]) => [
      key,
      { bank: text(a?.bank, 40), number: text(a?.number, 20), name: text(a?.name, 60) },
    ]));
  } catch {
    return {};
  }
};
export const saveAccounts = (accounts) => write(ACCOUNTS_KEY, accounts);
