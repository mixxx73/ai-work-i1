export interface ClientOptions {
  baseUrl: string;
}

export class ExpenseClient {
  constructor(private options: ClientOptions) {}

  async ping(): Promise<string> {
    const res = await fetch(`${this.options.baseUrl}/`);
    const data = await res.json();
    return data.status as string;
  }
}
