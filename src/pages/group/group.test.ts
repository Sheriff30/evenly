import { fireEvent, screen, waitFor, within } from '@testing-library/vue';
import axe from 'axe-core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Group } from '@/api/groups';
import { renderApp } from '@/testing/renderApp';

vi.mock('@/api/auth', () => ({
  authApi: {
    watch: async (onChange: (user: object) => void) =>
      onChange({ id: '7', email: 'lina@example.com', name: 'Lina', isGuest: false }),
  },
}));
const api = vi.hoisted(() => ({ list: vi.fn(), saveExpense: vi.fn(), pay: vi.fn() }));
vi.mock('@/api/groups', async (load) => ({ ...(await load<object>()), groupsApi: api }));

const GROUP: Group = {
  id: 'g1',
  name: 'Lisbon',
  currency: 'EUR',
  code: 'abc',
  isMine: true,
  people: [
    { id: 'a', name: 'Omar', isMe: true, hasAccount: true },
    { id: 'b', name: 'Kenji', isMe: false, hasAccount: false },
  ],
  expenses: [
    {
      id: 'e1',
      title: 'Dinner',
      category: 'food',
      amount: 5000,
      paidBy: 'a',
      spentOn: '2026-01-05',
      shares: { a: 2500, b: 2500 },
    },
  ],
  payments: [],
};

beforeEach(() => {
  api.list.mockResolvedValue([GROUP]);
});

describe('a group', () => {
  it('says what the person is owed, and by whom', async () => {
    const { container } = await renderApp('/app/groups/g1');
    expect(await screen.findByText('You are owed')).toBeTruthy();
    expect(screen.getByText('1 payment and everyone is even')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Record that Kenji paid Omar' }));
    expect(api.pay).toHaveBeenCalledWith({ group: 'g1', from: 'b', to: 'a', amount: 2500 }, expect.anything());
    const { violations } = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });

  it('saves an expense split to the last cent', async () => {
    await renderApp('/app/groups/g1');
    await fireEvent.click(await screen.findByRole('button', { name: 'Add an expense' }));
    const dialog = within(await screen.findByRole('dialog'));
    await fireEvent.update(dialog.getByLabelText(/^What was it/), 'Taxi');
    await fireEvent.update(dialog.getByLabelText(/^Amount/), '10,01');
    await fireEvent.click(dialog.getByRole('button', { name: 'Save the expense' }));
    await waitFor(() => expect(api.saveExpense).toHaveBeenCalled());
    expect(api.saveExpense.mock.calls[0]?.[0]).toMatchObject({
      group: 'g1',
      expense: { id: null, title: 'Taxi', amount: 1001, paidBy: 'a', shares: { a: 501, b: 500 } },
    });
  });

  it('won’t save exact amounts that don’t add up, and says what is left', async () => {
    await renderApp('/app/groups/g1');
    await fireEvent.click(await screen.findByRole('button', { name: 'Add an expense' }));
    const dialog = within(await screen.findByRole('dialog'));
    await fireEvent.update(dialog.getByLabelText(/^Amount/), '30');
    await fireEvent.click(dialog.getByRole('radio', { name: 'Exactly' }));
    await fireEvent.update(dialog.getByLabelText('Omar’s amount'), '12.50');
    expect(await dialog.findByText('€17.50 still to give out.')).toBeTruthy();
    expect(dialog.getByRole<HTMLButtonElement>('button', { name: 'Save the expense' }).disabled).toBe(true);
  });

  it('says so when there is no such group', async () => {
    await renderApp('/app/groups/other');
    expect(await screen.findByText('No such group')).toBeTruthy();
  });
});
