export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api";

export function formatRwf(amount: number | string): string {
  return `${Number(amount).toLocaleString()} RWF`;
}

export type Category = {
  id: number;
  name: string;
  slug: string;
};

export type Book = {
  id: number;
  category: Category;
  title: string;
  author: string;
  price: string;
  cover_url: string;
  stock: number;
  description: string;
  isbn: string | null;
  is_active: boolean;
};

export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

export async function apiGet<T>(
  path: string,
  accessToken?: string,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`API request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

function getApiErrorMessage(data: unknown, statusCode: number) {
  if (data && typeof data === "object") {
    if ("detail" in data) return String(data.detail);
    if ("file" in data) {
      const fileError = data.file;
      if (typeof fileError === "string") return fileError;
      if (Array.isArray(fileError) && typeof fileError[0] === "string") {
        return fileError[0];
      }
    }
  }
  return `API request failed with status ${statusCode}`;
}

export async function apiRequest<T>(
  path: string,
  accessToken: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(getApiErrorMessage(data, response.status));
  }

  return data as T;
}

export async function apiUpload<T>(
  path: string,
  accessToken: string,
  file: File,
): Promise<T> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
    cache: "no-store",
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(getApiErrorMessage(data, response.status));
  }

  return data as T;
}

export type Profile = {
  id: number;
  supabase_user_id: string;
  full_name: string;
  role: "customer" | "admin";
  phone: string;
  address: string;
};

export type CartItem = {
  id: number;
  book: Book;
  qty: number;
};

export type Cart = {
  id: number;
  items: CartItem[];
};

export type OrderItem = {
  id: number;
  book: number;
  title_snapshot: string;
  author_snapshot: string;
  price_snapshot: string;
  qty: number;
};

export type Order = {
  id: number;
  total: string;
  status: string;
  items: OrderItem[];
  created_at: string;
};

export type AdminAnalytics = {
  revenue: string;
  order_count: number;
  status_counts: { status: string; count: number }[];
  low_stock: {
    id: number;
    title: string;
    stock: number;
    category__name: string;
  }[];
  book_count: number;
  category_count: number;
};
