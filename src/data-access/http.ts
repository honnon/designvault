export async function apiGet<T>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const response = await fetch(url, { ...init, credentials: init?.credentials ?? 'include' });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, status: response.status, data: null, error: data?.error ?? 'Không thể tải dữ liệu.' };
    }
    return { ok: true, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Không thể kết nối máy chủ.' };
  }
}

export async function apiSend<T>(url: string, method: string, body?: unknown): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const response = await fetch(url, {
      method,
      credentials: 'include',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      return { ok: false, status: response.status, data, error: data?.error ?? 'Yêu cầu không thành công.' };
    }
    return { ok: true, status: response.status, data };
  } catch {
    return { ok: false, status: 0, data: null, error: 'Không thể kết nối máy chủ.' };
  }
}
