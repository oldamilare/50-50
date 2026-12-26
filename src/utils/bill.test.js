import { describe, expect, it } from 'vitest';
import { cleanBill } from './bill';

describe('restoring a saved bill', () => {
  it('survives rubbish', () => {
    [null, 5, 'x', {}, { people: 3, items: 'no', extras: null }, { items: [null, 4] }].forEach((raw) => {
      expect(cleanBill(raw)).toMatchObject({ step: 1, people: [], items: [] });
    });
  });
  it('drops shares of people who are gone and steps back so the bill can be finished', () => {
    const bill = cleanBill({
      step: 3,
      people: [{ id: 'a', name: 'Ada' }, { id: 'b', name: 'Bola' }],
      items: [{ name: 'Rice', price: 5000, shares: { ghost: 1 } }],
      payerId: 'ghost',
    });
    expect(bill.items[0]).toMatchObject({ price: '5000', shares: {} });
    expect(bill.step).toBe(2);
    expect(bill.payerId).toBeNull();
  });
});
