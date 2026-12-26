import { formatKobo } from './calculations';

const itemLine = (item) => {
  let note = '';
  if (item.sharedBy > 1) note = item.units === item.sharedBy ? ` (shared by ${item.sharedBy})` : ` (${item.mine} of ${item.units} shares)`;
  return `• ${item.name}${note}: ${formatKobo(item.amount)}`;
};

const accountLines = (account) => {
  const details = [account.bank, account.number, account.name].map((s) => s.trim()).filter(Boolean);
  return account.number.trim() ? ['', 'Please pay to:', ...details] : [];
};

export const extrasLabel = (row) => {
  const parts = [row.tax && 'VAT', row.service && 'service', row.tip && 'tip', row.discount && 'discount'].filter(Boolean);
  const text = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] || '';
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const hasExtras = (row) => row.tax || row.service || row.tip || row.discount;

export const personMessage = (row, { title, payer, account }) => [
  `Hi ${row.name}, your share${title ? ` of ${title}` : ' of the bill'} is *${formatKobo(row.total)}*.`,
  '',
  ...row.items.map(itemLine),
  ...(hasExtras(row) ? [`• ${extrasLabel(row)}: ${formatKobo(row.extras)}`] : []),
  ...(payer ? accountLines(account) : []),
].join('\n');

export const groupMessage = ({ title, rows, total, payer, account }) => [
  `*${title || 'Our bill'}: ${formatKobo(total)}*`,
  ...(payer ? [`${payer.name} paid.`] : []),
  '',
  ...rows.filter((row) => row.items.length > 0).map((row) => (
    `${row.name}: *${formatKobo(row.total)}*${payer?.id === row.id ? ' (own share)' : ''}`
  )),
  ...(payer ? accountLines(account) : []),
  '',
  'Split with 50-50',
].join('\n');

export const whatsappLink = (message) => `https://wa.me/?text=${encodeURIComponent(message)}`;

export const copyText = async (value) => {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
};
