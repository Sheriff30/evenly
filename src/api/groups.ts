import { supabase } from './supabase';

export const CATEGORIES = ['food', 'home', 'travel', 'fun', 'shopping', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Person = { id: string; name: string; isMe: boolean; hasAccount: boolean };
/** Amounts are whole numbers of the currency's smallest unit. `shares` is what each person used up. */
export type Expense = {
  id: string;
  title: string;
  category: Category;
  amount: number;
  paidBy: string;
  spentOn: string;
  shares: Record<string, number>;
};
export type Payment = { id: string; from: string; to: string; amount: number; paidOn: string };
export type Group = {
  id: string;
  name: string;
  currency: string;
  code: string;
  isMine: boolean;
  people: Person[];
  expenses: Expense[];
  payments: Payment[];
};
export type NewGroup = { name: string; currency: string; myName: string; others: string[] };
export type ExpenseDraft = Omit<Expense, 'id'> & { id: string | null };
export type Invite = { id: string; name: string; isMember: boolean; free: { id: string; name: string }[] };

/** They have paid for something, or owe for it. */
export class InvolvedError extends Error {
  override name = 'InvolvedError';
}

const COLUMNS = `id, name, currency, code, owner_id,
  people (id, name, user_id),
  expenses (id, title, category, amount, paid_by, spent_on, shares (person_id, amount)),
  payments (id, from_person, to_person, amount, paid_on)` as const;

export const groupsApi = {
  /** Everything the person shares with others. Row Level Security leaves the rest out. */
  async list(me: string): Promise<Group[]> {
    const { data, error } = await (
      await supabase()
    )
      .from('groups')
      .select(COLUMNS)
      .order('created_at', { ascending: false })
      .order('created_at', { referencedTable: 'people' })
      .order('spent_on', { referencedTable: 'expenses', ascending: false })
      .order('created_at', { referencedTable: 'expenses', ascending: false })
      .order('created_at', { referencedTable: 'payments', ascending: false });
    if (error) throw error;
    return data.map(({ owner_id, people, expenses, payments, ...group }) => ({
      ...group,
      isMine: owner_id === me,
      people: people.map(({ id, name, user_id }) => ({ id, name, isMe: user_id === me, hasAccount: !!user_id })),
      expenses: expenses.map(({ paid_by: paidBy, spent_on: spentOn, shares, ...expense }) => ({
        ...expense,
        paidBy,
        spentOn,
        shares: Object.fromEntries(shares.map(({ person_id, amount }) => [person_id, amount])),
      })),
      payments: payments.map(({ id, from_person: from, to_person: to, amount, paid_on: paidOn }) => ({
        id,
        from,
        to,
        amount,
        paidOn,
      })),
    }));
  },

  async create({ name, currency, myName: my_name, others }: NewGroup): Promise<string> {
    const { data, error } = await (await supabase()).rpc('create_group', { name, currency, my_name, others });
    if (error) throw error;
    return data;
  },

  async remove(id: string): Promise<void> {
    const { error } = await (await supabase()).from('groups').delete().eq('id', id);
    if (error) throw error;
  },

  async addPerson({ group, name }: { group: string; name: string }): Promise<void> {
    const { error } = await (await supabase()).from('people').insert({ group_id: group, name });
    if (error) throw error;
  },

  async removePerson(id: string): Promise<void> {
    const { error } = await (await supabase()).from('people').delete().eq('id', id);
    if (error?.code === '23503') throw new InvolvedError();
    if (error) throw error;
  },

  async saveExpense({ group, expense }: { group: string; expense: ExpenseDraft }): Promise<void> {
    const { id, title, category, amount, paidBy, spentOn, shares } = expense;
    const { error } = await (
      await supabase()
    ).rpc('save_expense', {
      group_id: group,
      // The function takes null for a new one; the generated types can't say so.
      expense_id: id as string,
      title,
      category,
      amount,
      paid_by: paidBy,
      spent_on: spentOn,
      shares,
    });
    if (error) throw error;
  },

  async removeExpense(id: string): Promise<void> {
    const { error } = await (await supabase()).from('expenses').delete().eq('id', id);
    if (error) throw error;
  },

  async pay({ group, from, to, amount }: { group: string; from: string; to: string; amount: number }): Promise<void> {
    const { error } = await (
      await supabase()
    )
      .from('payments')
      .insert({ group_id: group, from_person: from, to_person: to, amount });
    if (error) throw error;
  },

  async removePayment(id: string): Promise<void> {
    const { error } = await (await supabase()).from('payments').delete().eq('id', id);
    if (error) throw error;
  },

  /** What an invite is to; null when the link leads nowhere. */
  async peek(code: string): Promise<Invite | null> {
    const { data, error } = await (await supabase()).rpc('peek_group', { code });
    if (error) throw error;
    return data as Invite | null;
  },

  /** As someone already on the list, or as a new person with this name. */
  async join({ code, person, name }: { code: string; person: string | null; name: string }): Promise<string> {
    const { data, error } = await (await supabase()).rpc('join_group', { code, person_id: person as string, name });
    if (error) throw error;
    return data;
  },
};
