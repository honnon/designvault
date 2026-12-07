type SupabaseConfig = { url: string; publishableKey: string };

export function getSupabaseConfig(): SupabaseConfig | null {
  if (process.env.DESIGNVAULT_PLAYWRIGHT_MODE === 'true') return null;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url && !publishableKey) return null;
  if (!url || !publishableKey) {
    throw new Error('Set both NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.');
  }

  return { url: url.replace(/\/$/, ''), publishableKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

export async function supabaseSelect<T>(table: string, query: URLSearchParams): Promise<T[]> {
  const config = getSupabaseConfig();
  if (!config) throw new Error('Supabase is not configured.');

  const response = await fetch(`${config.url}/rest/v1/${table}?${query.toString()}`, {
    headers: {
      apikey: config.publishableKey,
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`Supabase read failed (${response.status}): ${details.slice(0, 300)}`);
  }

  return (await response.json()) as T[];
}
