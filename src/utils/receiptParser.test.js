import { describe, expect, it } from 'vitest';
import scans from './fixtures/scans.json';
import { parseAmount, parsePieces, parseText } from './receiptParser';

const brief = (result) => result.items.map((i) => [i.name, i.qty, i.price]);

const CHICKEN = [
  ['Jollof Rice', 2, 5000], ['Grilled Fish', 1, 9000], ['Chapman', 3, 4500], ['Fried Plantain', 1, 1200], ['Bottled Water', 4, 1600],
];
const PLACE = [
  ['Asun Rice', 2, 7600], ['Pepper Soup', 1, 4200], ['Beef Suya', 1, 3500], ['Star Lager', 3, 4500], ['Coke 50cl', 1, 700], ['Ofada Rice & Stew', 1, 5300],
];

describe('amounts', () => {
  it.each([
    ['5,000.00', 5000], ['1.597.50', 1597.5], ['5.000.00', 5000], ['7,600', 7600], ['N26,660', 26660], ['₦1,234,567.89', 1234567.89],
    ['700', 700], ['-1,000', -1000], ['(500)', -500], ['5k', 5000], ['2.5k', 2500], ['12.5', 12.5],
  ])('%s', (raw, value) => expect(parseAmount(raw)).toBe(value));
});

describe('real scanner output', () => {
  it.each(['r1-clean', 'r1-photo', 'r1-faded'])('%s', (name) => {
    const result = parsePieces(scans[name]);
    expect(brief(result)).toEqual(CHICKEN);
    expect(result.total).toBe(25027.5);
    expect(result.extras).toEqual({ tax: { mode: 'amount', value: '1597.5' }, service: { mode: 'amount', value: '2130' } });
  });
  it.each(['r2-clean', 'r2-photo', 'r2-faded'])('%s', (name) => {
    const result = parsePieces(scans[name]);
    expect(brief(result)).toEqual(PLACE);
    expect(result.total).toBe(26660);
    expect(result.extras).toEqual({ tax: { mode: 'amount', value: '1860' }, discount: { mode: 'amount', value: '1000' } });
    expect(result.title).toBe('THE PLACE RESTAURANT');
  });
});

describe('harder photos', () => {
  it('lines up rows in a photo taken at an angle', () => {
    const result = parsePieces(scans.skewed);
    expect(result.items.map((i) => [i.qty, i.price])).toEqual([[2, 6000], [1, 2200], [3, 900]]);
    expect(result.items[0].name).toBe('Turkey wings');
    expect(result.extras).toEqual({ tax: { mode: 'amount', value: '455' } });
    expect(result.total).toBe(9555);
  });
  it('reads a long receipt with quantity and price columns', () => {
    const result = parsePieces(scans['long-columns']);
    expect(result.items).toHaveLength(22);
    expect(result.items.at(-1)).toMatchObject({ name: 'Meat Pie', qty: 2, price: 12250, check: false });
    expect(result.items.reduce((s, i) => s + i.price, 0) + Number(result.extras.tax.value)).toBe(result.total);
  });
  it.each(['naira1', 'naira3'])('understands ₦ signs the scanner cannot read (%s)', (name) => {
    const result = parsePieces(scans[name]);
    expect(brief(result)).toEqual([['Jollof Rice', 1, 3500], ['Chicken', 2, 5000], ['Meat Pie', 1, 1200], ['Smoothie', 1, 2800]]);
    expect(result.total).toBe(13437.5);
  });
});

describe('text layouts', () => {
  it('reads quantity, unit price and amount columns', () => {
    expect(brief(parseText('ITEM QTY PRICE AMOUNT\nJollof Rice 2 2,500 5,000\nCoke 1 700 700\nTOTAL 5,700')))
      .toEqual([['Jollof Rice', 2, 5000], ['Coke', 1, 700]]);
  });
  it('joins a name with the price on the next line', () => {
    expect(brief(parseText('Turkey Wings\n2 x 3,000.00 6,000.00\nMoi Moi\n800.00'))).toEqual([['Turkey Wings', 2, 6000], ['Moi Moi', 1, 800]]);
  });
  it('reads casual typed lists', () => {
    expect(brief(parseText('Jollof rice - 5000\n2x Coke: 1,400\nSuya 3.5k\n7up 500\n7 Up 500')))
      .toEqual([['Jollof rice', 1, 5000], ['Coke', 2, 1400], ['Suya', 1, 3500], ['7up', 1, 500], ['7 Up', 1, 500]]);
  });
  it('keeps foods whose names look like receipt words', () => {
    expect(brief(parseText('Cashew nuts 1,500\nTable water 400\nChangi noodles 2,000'))).toEqual([['Cashew nuts', 1, 1500], ['Table water', 1, 400], ['Changi noodles', 1, 2000]]);
  });
  it('skips headers, phone numbers, addresses and payment lines', () => {
    const result = parseText('MAMA CASS\n12 Allen Avenue 100\n08031234567\nTel: 08031234567\nTable 7\nOrder No: 4512\nVAT No 1234567\nRice 2,000\nTotal Items 1\nTOTAL 2,000\nPOS 2,000\nTransfer to GTB 0123456789\nPromo code 500');
    expect(brief(result)).toEqual([['Rice', 1, 2000]]);
    expect(result.title).toBe('MAMA CASS');
  });
  it('does not add VAT that prices already include', () => {
    const result = parseText('Rice 2,000\nVAT 7.5% 139.53\nTOTAL 2,000');
    expect(result.taxIncluded).toBe(true);
    expect(result.extras.tax).toBeUndefined();
  });
  it('adds up two taxes and accepts a percentage with no amount', () => {
    const result = parseText('Rice 10,000\nVAT 7.5% 750\nConsumption Tax 5% 500\nService charge 10%\nTOTAL 12,250');
    expect(result.extras).toEqual({ tax: { mode: 'amount', value: '1250' }, service: { mode: 'percent', value: '10' } });
  });
  it('flags a line whose sums do not work', () => {
    expect(parseText('Rice 2 x 2,500 8,000').items[0].check).toBe(true);
  });
  it('copes with misspelt words from poor photos', () => {
    const result = parseText('Fish 82,000\nSoup 61,00u\nSUB TUTA 143,000\nT0TAL 143,O00\nCAS8 200,000\nCHANGE 57,000');
    expect(brief(result)).toEqual([['Fish', 1, 82000], ['Soup', 1, 61000]]);
    expect(result).toMatchObject({ total: 143000, matches: true });
  });
  it('spots totals and unknown taxes from the sums alone', () => {
    const result = parseText('Fish 5,000\nSoup 4,000\nXQZW 9,000\nLSCT 450\nWWWW 9,450\nQQQQ 10,000');
    expect(result.items).toHaveLength(2);
    expect(result).toMatchObject({ total: 9450, matches: true, extras: { tax: { value: '450' } } });
  });
  it('keeps the same item ordered twice', () => {
    expect(parseText('Iced tea\n1 @2,000 2,000\nIced tea\n1 @2,000 2,000\nTotal 4,000').items).toHaveLength(2);
  });
  it('works out one missing price and asks for it to be checked', () => {
    const result = parseText('1 Rice 5,000\n1 Baked Fish\n1 Soup 2,000\nTotal 10,000');
    expect(result.items[1]).toMatchObject({ name: 'Baked Fish', price: 3000, check: true });
  });
  it('leaves lines without a price for the user when several are missing', () => {
    const result = parseText('1 Rice 5,000\n1 Baked Fish\n1 Goat Meat\nTotal 10,000');
    expect(result.items.map((i) => i.price)).toEqual([5000, 0, 0]);
  });
  it('treats a voucher after the total as payment, but a later net total as a discount', () => {
    expect(parseText('Rice 5,000\nTotal 5,000\nVoucher 1,000\nCash 4,000')).toMatchObject({ extras: {}, total: 5000 });
    expect(parseText('Rice 5,000\nTotal 5,000\nDiscount 1,000\nNet amount 4,000')).toMatchObject({ extras: { discount: { value: '1000' } }, total: 4000 });
  });
  it('spots a discount from the sums when the word is unreadable', () => {
    expect(parseText('Coffee 82,000\nKatsu 112,000\nf9 8U5 TOTAL 194,000\nOTS0DUNT 19,400\neR 1OTAN 174,600\nCAS8 200,000'))
      .toMatchObject({ extras: { discount: { value: '19400' } }, total: 174600, matches: true });
  });
  it('does not mistake a deposit or a split payment for a discount', () => {
    ['Deposit 4,000\nBalance 6,000', 'Cash 4,000\nTransfer 6,000', 'Tunde 4,000\nChioma 6,000', 'Deposit 4,000\nLeft 6,000'].forEach((end) => {
      expect(parseText(`Rice 7,000\nFish 3,000\nTotal 10,000\n${end}`)).toMatchObject({ extras: {}, total: 10000, matches: true });
    });
  });
  it('returns nothing for text that is not a receipt', () => {
    expect(parseText('hello there\nhow are you').items).toEqual([]);
  });
});
