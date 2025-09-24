export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(path, { ...init, cache: "no-store" });
    if (!res.ok) throw new Error(`GET ${path} failed`);
    return res.json();
  }