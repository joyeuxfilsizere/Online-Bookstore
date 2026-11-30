"use client";

import { FormEvent, useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import {
  apiRequest,
  type Book,
  type Category,
  type PaginatedResponse,
} from "@/lib/api";
import { Archive, Layers3, Plus } from "lucide-react";
import { BookCover } from "@/components/book-cover";

const emptyBook = {
  title: "",
  author: "",
  price: "",
  stock: 0,
  description: "",
  isbn: "",
  category_id: 0,
  cover_url: "/images/book-placeholder.svg",
  is_active: true,
};

export default function AdminBooksPage() {
  const { session } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyBook);
  const [categoryName, setCategoryName] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [message, setMessage] = useState("");

  async function load() {
    if (!session) return;
    try {
      const [bookData, categoryData] = await Promise.all([
        apiRequest<PaginatedResponse<Book>>("/books/?page_size=100", session.access_token),
        apiRequest<PaginatedResponse<Category>>("/categories/", session.access_token),
      ]);
      setBooks(bookData.results);
      setCategories(categoryData.results);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load catalog.");
    }
  }

  useEffect(() => {
    if (!session) return;
    let ignore = false;

    Promise.all([
      apiRequest<PaginatedResponse<Book>>("/books/?page_size=100", session.access_token),
      apiRequest<PaginatedResponse<Category>>("/categories/", session.access_token),
    ])
      .then(([bookData, categoryData]) => {
        if (!ignore) {
          setBooks(bookData.results);
          setCategories(categoryData.results);
        }
      })
      .catch((error: Error) => {
        if (!ignore) setMessage(error.message);
      });

    return () => {
      ignore = true;
    };
  }, [session]);

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const name = categoryName.trim();
    if (!name) return;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    try {
      await apiRequest("/categories/", session.access_token, "POST", { name, slug });
      await load();
      setCategoryName("");
      setShowCategoryForm(false);
      setMessage("Category created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create category.");
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    if (!form.category_id) {
      setMessage("Choose a category.");
      return;
    }
    try {
      await apiRequest("/books/", session.access_token, "POST", form);
      setForm(emptyBook);
      await load();
      setMessage("Book created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create book.");
    }
  }

  async function updateBook(book: Book, patch: Partial<Book>) {
    if (!session) return;
    try {
      await apiRequest(
        `/books/${book.id}/`,
        session.access_token,
        "PATCH",
        patch,
      );
      await load();
      setMessage("Book updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update book.");
    }
  }

  async function archiveBook(book: Book) {
    if (!session) return;
    if (!window.confirm(`Archive "${book.title}"?`)) return;
    try {
      await apiRequest(`/books/${book.id}/`, session.access_token, "DELETE");
      await load();
      setMessage("Book archived or deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not archive book.");
    }
  }

  return (
    <AdminGate>
      <main className="content-page admin-page">
        <p className="eyebrow">Content management</p>
        <h1>Books and categories</h1>
        {message ? <p className="status">{message}</p> : null}

        <section className="admin-section">
          <div className="section-heading">
            <h2><Plus size={20} aria-hidden="true" /> Add a book</h2>
            <button type="button" className="secondary-button" onClick={() => setShowCategoryForm(!showCategoryForm)}>
              <Layers3 size={16} aria-hidden="true" /> Manage categories
            </button>
          </div>
          {showCategoryForm ? (
            <form className="category-create-form" onSubmit={createCategory}>
              <label>
                New category
                <input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="e.g. Contemporary fiction" required />
              </label>
              <button type="submit">Create category</button>
              <div className="category-chips">
                {categories.map((category) => <span key={category.id}>{category.name}</span>)}
              </div>
            </form>
          ) : null}
          <form className="admin-form" onSubmit={submit}>
            <label>Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required /></label>
            <label>Author<input value={form.author} onChange={(event) => setForm({ ...form, author: event.target.value })} required /></label>
            <label>Category
              <select value={form.category_id} onChange={(event) => setForm({ ...form, category_id: Number(event.target.value) })} required>
                <option value="0">Choose category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label>Price (RWF)<input type="number" step="1" min="0" value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} required /></label>
            <label>Stock<input type="number" min="0" value={form.stock} onChange={(event) => setForm({ ...form, stock: Number(event.target.value) })} required /></label>
            <label>ISBN<input value={form.isbn} onChange={(event) => setForm({ ...form, isbn: event.target.value })} /></label>
            <label className="full-field">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
            <button className="full-field" type="submit">Create book</button>
          </form>
        </section>

        <section className="admin-section">
          <h2><Layers3 size={20} aria-hidden="true" /> Catalog <span className="section-count">{books.length} books</span></h2>
          <div className="admin-book-list">
            {books.map((book) => (
              <article className="admin-book-row" key={book.id}>
                <BookCover isbn={book.isbn} title={book.title} />
                <div>
                  <strong>{book.title}</strong>
                  <span>{book.author} · {book.category.name}</span>
                </div>
                <label>Price
                  <input type="number" step="1" defaultValue={book.price} onBlur={(event) => updateBook(book, { price: event.target.value })} />
                </label>
                <label>Stock
                  <input type="number" min="0" defaultValue={book.stock} onBlur={(event) => updateBook(book, { stock: Number(event.target.value) })} />
                </label>
                <label>Active
                  <select defaultValue={book.is_active ? "true" : "false"} onChange={(event) => updateBook(book, { is_active: event.target.value === "true" })}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </label>
                <button type="button" className="danger-button" onClick={() => archiveBook(book)}><Archive size={15} aria-hidden="true" /> Archive</button>
              </article>
            ))}
          </div>
        </section>
      </main>
    </AdminGate>
  );
}
