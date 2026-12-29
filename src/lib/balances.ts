import type { Group } from '@/api/groups';

export type Transfer = { from: string; to: string; amount: number };

/** What each person has put in, less what they have used up. Above zero: the group owes them. */
export const balancesOf = ({
  people,
  expenses,
  payments,
}: Pick<Group, 'people' | 'expenses' | 'payments'>): Map<string, number> => {
  const balances = new Map(people.map(({ id }) => [id, 0]));
  const add = (person: string, amount: number) => balances.set(person, (balances.get(person) ?? 0) + amount);
  for (const { paidBy, amount, shares } of expenses) {
    add(paidBy, amount);
    for (const [person, share] of Object.entries(shares)) add(person, -share);
  }
  for (const { from, to, amount } of payments) {
    add(from, amount);
    add(to, -amount);
  }
  return balances;
};

/** Who pays whom so that everyone is even: whoever owes the most pays whoever is owed the most, until nobody owes. */
export const settle = (balances: ReadonlyMap<string, number>): Transfer[] => {
  const debts = [...balances]
    .filter(([, amount]) => amount < 0)
    .map(([person, amount]) => ({ person, amount: -amount }));
  const credits = [...balances].filter(([, amount]) => amount > 0).map(([person, amount]) => ({ person, amount }));
  const largest = (list: { person: string; amount: number }[]) => list.reduce((a, b) => (b.amount > a.amount ? b : a));
  const transfers: Transfer[] = [];
  while (debts.some(({ amount }) => amount) && credits.some(({ amount }) => amount)) {
    // An exact match closes two people with one payment.
    const pair = debts.flatMap((debt) =>
      credits.filter(({ amount }) => amount && amount === debt.amount).map((credit) => ({ debt, credit })),
    )[0];
    const debt = pair?.debt ?? largest(debts);
    const credit = pair?.credit ?? largest(credits);
    const amount = Math.min(debt.amount, credit.amount);
    transfers.push({ from: debt.person, to: credit.person, amount });
    debt.amount -= amount;
    credit.amount -= amount;
  }
  return transfers;
};
