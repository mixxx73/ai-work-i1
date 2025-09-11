export type User = { id: string; name: string; email: string };
export type GroupRead = { id: string; name: string; members: string[] };
export type ExpenseRead = { id: string; group_id: string; amount: number; description: string | null; payer_id: string };

export class ExpenseClient {
  private baseUrl: string;
  private _token: string | null = null;
  constructor({ baseUrl }: { baseUrl: string } = { baseUrl: '/api' }) {
    this.baseUrl = baseUrl;
  }
  setToken(t: string | null) { this._token = t; }
  async login({ email, password }: { email: string; password: string }): Promise<{ access_token: string }> {
    return { access_token: `fake.${Buffer.from(email).toString('base64')}.${Buffer.from(password).toString('base64')}` };
  }
  async signup({ name, email }: { name: string; email: string; password: string }): Promise<{ access_token: string }> {
    return { access_token: `fake.${Buffer.from(name).toString('base64')}.${Buffer.from(email).toString('base64')}` };
  }
  async me(): Promise<User> {
    return { id: 'u_me', name: 'Test User', email: 'me@example.com' };
  }
  async listUsers(): Promise<User[]> {
    return [
      { id: 'u1', name: 'Alice', email: 'alice@example.com' },
      { id: 'u2', name: 'Bob', email: 'bob@example.com' },
      { id: 'u_me', name: 'Test User', email: 'me@example.com' },
    ];
  }
  async listGroups(): Promise<GroupRead[]> {
    return [
      { id: 'g1', name: 'Test Group', members: ['u1', 'u_me'] },
      { id: 'g2', name: 'Another Group', members: ['u2'] },
    ];
  }
  async createGroup(name: string): Promise<GroupRead> {
    return { id: `g_${name.toLowerCase()}`, name, members: [] };
  }
  async updateGroup(id: string, name: string): Promise<GroupRead> {
    return { id, name, members: ['u1'] };
  }
  async joinGroup(id: string, userId: string): Promise<GroupRead> {
    return { id, name: 'Joined', members: ['u1', userId] };
  }
  async listGroupExpenses(groupId: string): Promise<ExpenseRead[]> {
    return [
      { id: 'e1', group_id: groupId, amount: 12.34, description: 'Snacks', payer_id: 'u1' },
    ];
  }
  async createExpense({ group_id, amount, description, payer_id }: { group_id: string; amount: number; description: string | null; payer_id: string }): Promise<ExpenseRead> {
    return { id: 'e_new', group_id, amount, description, payer_id };
  }
}

