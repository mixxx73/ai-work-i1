import type { GroupRead, ExpenseRead, User, BalanceEntry } from '@client/index';
import { formatDistanceToNow } from 'date-fns';
import React from 'react';

import { useAuth } from '../auth/useAuth';

export const Expenses: React.FC = () => {
  const { client } = useAuth();
  const [groups, setGroups] = React.useState<GroupRead[] | null>(null);
  const [myGroups, setMyGroups] = React.useState<GroupRead[] | null>(null);
  const [selectedGroup, setSelectedGroup] = React.useState<string | null>(null);
  const [expenses, setExpenses] = React.useState<ExpenseRead[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [balances, setBalances] = React.useState<BalanceEntry[] | null>(null);
  const [balancesError, setBalancesError] = React.useState<string | null>(null);
  const [relativeMode, setRelativeMode] = React.useState(true);

  // Persist balance mode across sessions
  React.useEffect(() => {
    try {
      const v = localStorage.getItem('expense_bal_mode');
      if (v === 'group') setRelativeMode(false);
      else if (v === 'relative') setRelativeMode(true);
    } catch {}
  }, []);
  React.useEffect(() => {
    try {
      localStorage.setItem('expense_bal_mode', relativeMode ? 'relative' : 'group');
    } catch {}
  }, [relativeMode]);
  const [users, setUsers] = React.useState<User[] | null>(null);
  const [me, setMe] = React.useState<User | null>(null);

  const [amount, setAmount] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [creating, setCreating] = React.useState(false);
  const [payerId, setPayerId] = React.useState<string>('');

  React.useEffect(() => {
    let mounted = true;
    Promise.all([client.listGroups(), client.me(), client.listUsers()])
      .then(([gs, meUser, us]) => {
        if (!mounted) return;
        setGroups(gs);
        const mine = gs.filter((g) => g.members.includes(meUser.id));
        setMyGroups(mine);
        if (mine.length > 0) setSelectedGroup((prev) => prev ?? mine[0].id);
        setUsers(us);
        setMe(meUser);
        setPayerId(meUser.id);
      })
      .catch((e) => setError(e?.message || 'Failed to load groups'));
    return () => {
      mounted = false;
    };
  }, [client]);

  React.useEffect(() => {
    let mounted = true;
    if (!selectedGroup) {
      setExpenses(null);
      setBalances(null);
      return;
    }
    setExpenses(null);
    setBalances(null);
    client
      .listGroupExpenses(selectedGroup)
      .then((es) => {
        if (mounted) setExpenses(es);
      })
      .catch((e) => setError(e?.message || 'Failed to load expenses'));
    client
      .listGroupBalances(selectedGroup)
      .then((bs) => {
        if (mounted) setBalances(bs);
      })
      .catch((e) => setBalancesError(e?.message || 'Failed to load balances'));
    return () => {
      mounted = false;
    };
  }, [client, selectedGroup]);

  // Ensure payer stays valid for the selected group
  React.useEffect(() => {
    if (!selectedGroup || !groups || !users) return;
    const g = groups.find((x) => x.id === selectedGroup);
    if (!g) return;
    const memberIds = new Set(g.members);
    if (!memberIds.has(payerId)) {
      if (me && memberIds.has(me.id)) {
        setPayerId(me.id);
      } else if (g.members.length > 0) {
        setPayerId(g.members[0]);
      } else {
        setPayerId('');
      }
    }
  }, [selectedGroup, groups, users, me, payerId]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup) return;
    const amt = parseFloat(amount);
    if (Number.isNaN(amt) || amt <= 0) {
      setError('Enter a valid amount > 0');
      return;
    }
    try {
      setCreating(true);
      setError(null);
      const created = await client.createExpense({
        group_id: selectedGroup,
        amount: amt,
        description: description || null,
        payer_id: payerId,
      });
      setExpenses((prev) => (prev ? [created, ...prev] : [created]));
      // Refresh balances after creating an expense
      try {
        const bs = await client.listGroupBalances(selectedGroup);
        setBalances(bs);
        setBalancesError(null);
      } catch (e: any) {
        setBalancesError(e?.message || 'Failed to refresh balances');
      }
      setAmount('');
      setDescription('');
    } catch (e: any) {
      setError(e?.message || 'Failed to create expense');
    } finally {
      setCreating(false);
    }
  };

  const groupOptions = (myGroups ?? []).map((g) => (
    <option key={g.id} value={g.id}>
      {g.name || 'Untitled'}
    </option>
  ));

  const selectedGroupObj = (groups ?? []).find((g) => g.id === selectedGroup) || null;
  const memberUsers: User[] =
    selectedGroupObj && users ? users.filter((u) => selectedGroupObj.members.includes(u.id)) : [];
  const payerOptions = memberUsers.map((u) => (
    <option key={u.id} value={u.id}>
      {u.name} ({u.email})
    </option>
  ));
  const userById = React.useMemo(() => {
    const m = new Map<string, User>();
    (users ?? []).forEach((u) => m.set(u.id, u));
    return m;
  }, [users]);

  const totals = React.useMemo(() => {
    if (!balances || !me) return null;
    const meBal = balances.find((b) => b.user_id === me.id)?.balance || 0;
    if (meBal === 0) return { pos: 0, neg: 0 };
    const pos = meBal > 0 ? Math.round(meBal * 100) / 100 : 0;
    const neg = meBal < 0 ? Math.round(-meBal * 100) / 100 : 0;
    return { pos, neg };
  }, [balances, me]);

  const totalsGroup = React.useMemo(() => {
    if (!balances) return null;
    let pos = 0;
    let neg = 0;
    for (const b of balances) {
      if (b.balance > 0) pos += b.balance;
      else if (b.balance < 0) neg += -b.balance;
    }
    pos = Math.round(pos * 100) / 100;
    neg = Math.round(neg * 100) / 100;
    return { pos, neg };
  }, [balances]);

  const relativeBalances = React.useMemo(() => {
    if (!balances || !me) return null as Map<string, number> | null;
    const meEntry = balances.find((b) => b.user_id === me.id);
    const meBal = meEntry ? meEntry.balance : 0;
    const result = new Map<string, number>();
    if (meBal > 0) {
      let remaining = meBal;
      const debtors = balances
        .filter((b) => b.user_id !== me.id && b.balance < 0)
        .sort((a, b) => a.balance - b.balance); // most negative first
      for (const d of debtors) {
        if (remaining <= 0) {
          result.set(d.user_id, 0);
          continue;
        }
        const amt = Math.min(remaining, -d.balance);
        result.set(d.user_id, amt);
        remaining -= amt;
      }
      // others not owing me -> 0
      balances
        .filter((b) => b.user_id !== me.id && b.balance >= 0)
        .forEach((b) => result.set(b.user_id, 0));
      result.set(me.id, 0);
    } else if (meBal < 0) {
      let remaining = -meBal;
      const creditors = balances
        .filter((b) => b.user_id !== me.id && b.balance > 0)
        .sort((a, b) => b.balance - a.balance); // largest positive first
      for (const c of creditors) {
        if (remaining <= 0) {
          result.set(c.user_id, 0);
          continue;
        }
        const amt = Math.min(remaining, c.balance);
        result.set(c.user_id, -amt);
        remaining -= amt;
      }
      // others not credited by me -> 0
      balances
        .filter((b) => b.user_id !== me.id && b.balance <= 0)
        .forEach((b) => result.set(b.user_id, 0));
      result.set(me.id, 0);
    } else {
      balances.forEach((b) => result.set(b.user_id, 0));
    }
    return result;
  }, [balances, me]);

  const timeAgo = (iso: string) => formatDistanceToNow(new Date(iso), { addSuffix: true });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <label style={{ fontWeight: 600 }}>Group</label>
        <select
          value={selectedGroup || ''}
          onChange={(e) => setSelectedGroup(e.target.value || null)}
          style={{ padding: 6 }}
        >
          {groupOptions}
        </select>
      </div>

      <form
        onSubmit={onCreate}
        style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
      >
        <input
          type="number"
          step="0.01"
          min="0"
          placeholder="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          style={{ width: 140, padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}
        />
        <select
          value={payerId}
          onChange={(e) => setPayerId(e.target.value)}
          style={{ minWidth: 220, padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}
          aria-label="Payer"
        >
          {payerOptions}
        </select>
        <input
          type="text"
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{
            flex: 1,
            minWidth: 240,
            padding: 8,
            border: '1px solid #e5e7eb',
            borderRadius: 6,
          }}
        />
        <button type="submit" disabled={creating || !selectedGroup || !amount || !payerId}>
          {creating ? 'Adding…' : 'Add expense'}
        </button>
      </form>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 style={{ margin: '8px 0' }}>Balances</h3>
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            <label>
              <input
                type="radio"
                name="bal-mode"
                checked={relativeMode}
                onChange={() => setRelativeMode(true)}
              />{' '}
              relative to me
            </label>
            <label style={{ marginLeft: 8 }}>
              <input
                type="radio"
                name="bal-mode"
                checked={!relativeMode}
                onChange={() => setRelativeMode(false)}
              />{' '}
              group
            </label>
          </div>
        </div>
        <div style={{ color: '#6b7280', fontSize: 12, marginBottom: 6 }}>
          {relativeMode
            ? "Shows, for each member, whether they owe you, you owe them, or you're even."
            : 'Overall group balances; positive = owed, negative = owes.'}
        </div>
        {balancesError && <div style={{ color: 'red' }}>{balancesError}</div>}
        {!balances && !balancesError && <div>Loading balances…</div>}
        {balances && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {relativeMode ? (
              <>
                {(memberUsers.length ? memberUsers : (users ?? []))
                  .filter((u) => !me || u.id !== me.id)
                  .map((u) => {
                    const val = relativeBalances?.get(u.id) ?? 0;
                    let text = 'even';
                    let color = '#6b7280';
                    if (val > 0) {
                      text = `owes you $${val.toFixed(2)}`;
                      color = '#16a34a';
                    } else if (val < 0) {
                      text = `you owe $${(-val).toFixed(2)}`;
                      color = '#dc2626';
                    }
                    return (
                      <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          {u.name} ({u.email})
                        </div>
                        <div style={{ color }}>{text}</div>
                      </div>
                    );
                  })}
                {totals && (
                  <div
                    style={{
                      marginTop: 6,
                      paddingTop: 6,
                      borderTop: '1px solid #e5e7eb',
                      color: '#6b7280',
                    }}
                  >
                    {totals.pos > 0 && (
                      <div>
                        Net: others owe you{' '}
                        <span style={{ color: '#16a34a' }}>${totals.pos.toFixed(2)}</span>
                      </div>
                    )}
                    {totals.neg > 0 && (
                      <div>
                        Net: you owe others{' '}
                        <span style={{ color: '#dc2626' }}>${totals.neg.toFixed(2)}</span>
                      </div>
                    )}
                    {totals.pos === 0 && totals.neg === 0 && <div>Net: even</div>}
                  </div>
                )}
              </>
            ) : (
              <>
                {(memberUsers.length ? memberUsers : (users ?? [])).map((u) => {
                  const entry = balances.find((b) => b.user_id === u.id);
                  const val = entry ? entry.balance : 0;
                  const pos = val > 0;
                  return (
                    <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        {u.name} ({u.email})
                      </div>
                      <div style={{ color: pos ? '#16a34a' : val < 0 ? '#dc2626' : '#6b7280' }}>
                        {pos ? '+' : ''}
                        {val.toFixed(2)}
                      </div>
                    </div>
                  );
                })}
                {totalsGroup && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginTop: 6,
                      paddingTop: 6,
                      borderTop: '1px solid #e5e7eb',
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>Totals</div>
                    <div>
                      <span style={{ color: '#16a34a', marginRight: 8 }}>
                        +{totalsGroup.pos.toFixed(2)}
                      </span>
                      <span style={{ color: '#dc2626' }}>-{totalsGroup.neg.toFixed(2)}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {error && <div style={{ color: 'red' }}>{error}</div>}

      <div>
        {!expenses ? (
          <div>Loading expenses…</div>
        ) : expenses.length === 0 ? (
          <div>No expenses yet.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[...expenses]
              .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
              .map((e) => (
                <div
                  key={e.id}
                  style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: 8,
                    padding: 12,
                    background: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{`$${e.amount.toFixed(2)}`}</div>
                      {e.description && (
                        <div style={{ color: '#6b7280', fontSize: 12 }}>{e.description}</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ color: '#6b7280', fontSize: 12 }}>
                        payer:{' '}
                        {userById.get(e.payer_id) ? (
                          <span>
                            {userById.get(e.payer_id)!.name} ({userById.get(e.payer_id)!.email})
                          </span>
                        ) : (
                          <code>{e.payer_id}</code>
                        )}
                      </div>
                      <div style={{ color: '#6b7280', fontSize: 12 }}>{timeAgo(e.created_at)}</div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};
