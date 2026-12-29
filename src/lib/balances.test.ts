import { describe, expect, it } from 'vitest';

import { balancesOf, settle } from './balances';
import { divide, formatMoney, parseMoney } from './money';

describe('divide', () => {
  it('never loses a cent', () => {
    expect(divide(1000, [1, 1, 1])).toEqual([334, 333, 333]);
    expect(divide(1, [1, 1])).toEqual([1, 0]);
    expect(divide(1001, [2, 1, 0])).toEqual([667, 334, 0]);
    expect(divide(500, [0, 0])).toEqual([0, 0]);
  });
});

describe('money', () => {
  it('is read however it is typed', () => {
    expect(['12.5', '12,50', '1,250', '١٢٫٥', '1,250.75', '.5'].map((text) => parseMoney(text, 'EUR'))).toEqual([
      1250, 1250, 125000, 1250, 125075, 50,
    ]);
    expect(['', 'ten', '-4', '1.2.3'].map((text) => parseMoney(text, 'EUR'))).toEqual([null, null, null, null]);
  });

  it('follows its currency: none has the same cents', () => {
    expect(parseMoney('12.5', 'KWD')).toBe(12500);
    expect(parseMoney('1250', 'JPY')).toBe(1250);
    expect(formatMoney(1250, 'JPY', 'en')).toBe('¥1,250');
    expect(formatMoney(1250, 'EUR', 'en')).toBe('€12.50');
    expect(formatMoney(1200, 'EUR', 'en')).toBe('€12');
  });
});

describe('balances', () => {
  const people = ['a', 'b', 'c'].map((id) => ({ id, name: id, isMe: false, hasAccount: false }));
  const expense = {
    id: '1',
    title: 'Dinner',
    category: 'food' as const,
    spentOn: '2026-01-01',
    amount: 900,
    paidBy: 'a',
  };

  it('add up to nothing, whatever happened', () => {
    const balances = balancesOf({
      people,
      expenses: [{ ...expense, shares: { a: 300, b: 300, c: 300 } }],
      payments: [{ id: '1', from: 'b', to: 'a', amount: 100, paidOn: '2026-01-02' }],
    });
    expect(Object.fromEntries(balances)).toEqual({ a: 500, b: -200, c: -300 });
  });

  it('settle in as few payments as they can', () => {
    expect(
      settle(
        new Map([
          ['a', 500],
          ['b', -200],
          ['c', -300],
        ]),
      ),
    ).toEqual([
      { from: 'c', to: 'a', amount: 300 },
      { from: 'b', to: 'a', amount: 200 },
    ]);
    // The exact match goes first: two payments instead of three.
    expect(
      settle(
        new Map([
          ['a', 400],
          ['b', 300],
          ['c', -300],
          ['d', -400],
        ]),
      ),
    ).toHaveLength(2);
    expect(settle(new Map([['a', 0]]))).toEqual([]);
  });
});
