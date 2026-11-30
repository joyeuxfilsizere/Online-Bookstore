"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AdminGate } from "@/components/admin-gate";
import {
  apiUpload,
  apiRequest,
  type Book,
  type Category,
  type PaginatedResponse,
} from "@/lib/api";
import { Archive, ImagePlus, Layers3, Plus } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const emptyBook = {
  title: "",
  author: "",
  price: "",
  stock: 0,
  description: "",
  isbn: "",
  category_id: 0,
  is_active: true,
};

function CoverImageInput({ onFile }: { onFile: (file: File | null) => void }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const previewRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
    setError("");

    const file = event.target.files?.[0] ?? null;
    onFile(null);
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setError("Choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Cover images must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    previewRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
    onFile(file);
  }

  return (
    <div className="admin-cover-picker">
      <label className="admin-cover-field">
        <span className="admin-cover-title">
          Cover image <span>Required</span>
        </span>
        <span className="admin-cover-file-control">
          <ImagePlus size={18} aria-hidden="true" />
          <span>Select cover image</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={selectFile}
            required
          />
        </span>
        <small>JPEG, PNG, or WebP. Maximum file size: 5 MB.</small>
        {error ? <span className="admin-cover-error" role="alert">{error}</span> : null}
      </label>
      {previewUrl ? (
        <div className="admin-cover-preview">
          <Image
            src={previewUrl}
            alt="Selected book cover preview"
            fill
            sizes="88px"
            unoptimized
          />
        </div>
      ) : null}
    </div>
  );
}

export default function AdminBooksPage() {
  const { session } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState(emptyBook);
  const [categoryName, setCategoryName] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [message, setMessage] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPickerKey, setCoverPickerKey] = useState(0);
  const [savingBook, setSavingBook] = useState(false);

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
    if (!coverFile) {
      setMessage("Choose a cover image before creating the book.");
      return;
    }
    if (!form.category_id) {
      setMessage("Choose a category.");
      return;
    }
    setSavingBook(true);
    setMessage("");
    try {
      const { cover_url: coverUrl } = await apiUpload<{ cover_url: string }>(
        "/book-covers/",
        session.access_token,
        coverFile,
      );
      await apiRequest("/books/", session.access_token, "POST", {
        ...form,
        cover_url: coverUrl,
      });
      setForm(emptyBook);
      setCoverFile(null);
      setCoverPickerKey((key) => key + 1);
      await load();
      setMessage("Book created with cover.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create book.");
    } finally {
      setSavingBook(false);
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
      <main className="admin-content">
        <div className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Inventory</p>
            <h1>Books and categories</h1>
            <p className="admin-page-description">
              Build and maintain the titles available in your bookstore.
            </p>
          </div>
        </div>
        {message ? <p className="admin-alert" role="status">{message}</p> : null}

        <Card className="admin-panel admin-management-card">
          <CardHeader className="admin-panel-header">
            <div>
              <CardTitle><Plus size={18} aria-hidden="true" /> Add a book</CardTitle>
              <CardDescription>Add a title to your storefront catalog.</CardDescription>
            </div>
            <button
              type="button"
              className="admin-button admin-button-outline"
              onClick={() => setShowCategoryForm(!showCategoryForm)}
            >
              <Layers3 size={16} aria-hidden="true" />
              Manage categories
            </button>
          </CardHeader>
          <CardContent>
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
              <div className="full-field">
                <CoverImageInput
                  key={coverPickerKey}
                  onFile={(file) => {
                    setCoverFile(file);
                    if (file) setMessage("");
                  }}
                />
              </div>
              <label className="full-field">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
              <button className="full-field admin-button" type="submit" disabled={savingBook}>
                {savingBook ? "Uploading cover..." : "Create book"}
              </button>
            </form>
          </CardContent>
        </Card>

        <Card className="admin-panel admin-management-card">
          <CardHeader className="admin-panel-header">
            <div>
              <CardTitle><Layers3 size={18} aria-hidden="true" /> Catalog</CardTitle>
              <CardDescription>Update book details and availability.</CardDescription>
            </div>
            <span className="admin-count-badge">{books.length} books</span>
          </CardHeader>
          <CardContent>
            <div className="admin-book-list">
              {books.map((book) => (
                <article className="admin-book-row" key={book.id}>
                  <BookCover coverUrl={book.cover_url} isbn={book.isbn} title={book.title} />
                  <div className="admin-book-info">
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
                  <button type="button" className="admin-button admin-button-danger" onClick={() => archiveBook(book)}><Archive size={15} aria-hidden="true" /> Archive</button>
                </article>
              ))}
              {!books.length ? (
                <p className="admin-empty-state">Your catalog is empty. Add your first book above.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </main>
    </AdminGate>
  );
}
