import { describe, expect, it } from 'vitest';
import { allocate, billTotals, emptyExtras, formatKobo, splitBill } from './calculations';

const people = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id, name: id }));
const item = (price, shares) => ({ id: `${price}`, name: 'x', price, shares });
const pct = (value) => ({ mode: 'percent', value });

describe('money', () => {
  it('splits without losing a kobo', () => {
    expect(allocate(1000000, [1, 1, 1])).toEqual([333334, 333333, 333333]);
    expect(allocate(0, [1, 2])).toEqual([0, 0]);
  });

  it('formats naira', () => {
    expect(formatKobo(626666)).toBe('₦6,266.66');
    expect(formatKobo(500000)).toBe('₦5,000');
    expect(formatKobo(1050)).toBe('₦10.50');
  });

  it('always makes shares add up to the total', () => {
    for (let n = 2; n <= 7; n += 1) {
      for (const price of ['100', '9999.99', '20000', '33.33', '1']) {
        const group = people.slice(0, n);
        const everyone = Object.fromEntries(group.map((p, i) => [p.id, i + 1]));
        const extras = { ...emptyExtras(), tax: pct('7.5'), service: pct('10'), tip: pct('3.3'), discount: { mode: 'amount', value: '0.77' } };
        const { totals, people: rows } = splitBill({ people: group, items: [item(price, everyone), item('777.77', { a: 1 })], extras });
        expect(rows.reduce((s, r) => s + r.total, 0)).toBe(totals.total);
      }
    }
  });

  it('splits by units, e.g. two drinks against one', () => {
    const { people: rows } = splitBill({ people: people.slice(0, 2), items: [item('4500', { a: 2, b: 1 })], extras: emptyExtras() });
    expect(rows.map((r) => r.total)).toEqual([300000, 150000]);
  });

  it('takes the discount off before percentages and never goes below zero', () => {
    const extras = { ...emptyExtras(), tax: pct('7.5'), discount: { mode: 'amount', value: '1000' } };
    expect(billTotals([item('25800', {})], extras).total).toBe(2666000);
    expect(billTotals([item('500', {})], extras).total).toBe(0);
  });

  it('caps silly percentages at 100 and reports unassigned items', () => {
    const extras = { ...emptyExtras(), tax: pct('150') };
    const result = splitBill({ people: people.slice(0, 2), items: [item('100', {})], extras });
    expect(result.totals.total).toBe(20000);
    expect(result.unassigned).toHaveLength(1);
  });
});
