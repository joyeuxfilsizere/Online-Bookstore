import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { BookCover } from "@/components/book-cover";
import { AddToCart } from "@/components/add-to-cart";
import { apiGet, formatRwf, type Book } from "@/lib/api";

export const instant = false;

export default async function BookDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let book: Book | null = null;
  let error = "";

  try {
    book = await apiGet<Book>(`/books/${encodeURIComponent(id)}/`);
  } catch (requestError) {
    error =
      requestError instanceof Error
        ? requestError.message
        : "Could not load this book.";
  }

  return (
    <>
      <SiteHeader />
      <main className="book-detail-page">
        <Link className="book-detail-back" href="/#books">
          Back to books
        </Link>
        {error ? (
          <p className="status error" role="alert">
            Book details are unavailable. {error}
          </p>
        ) : book && !book.is_active ? (
          <p className="landing-state">This book is no longer available.</p>
        ) : book ? (
          <article className="book-detail-layout">
            <BookCover
              coverUrl={book.cover_url}
              isbn={book.isbn}
              title={book.title}
              className="book-detail-cover"
            />
            <div className="book-detail-copy">
              <p className="eyebrow">{book.category.name}</p>
              <h1>{book.title}</h1>
              <p className="book-detail-author">by {book.author}</p>
              <p className="book-detail-description">
                {book.description || "No description is available for this book yet."}
              </p>
              <strong className="book-detail-price">{formatRwf(book.price)}</strong>
              <p
                className={
                  book.stock > 0
                    ? "book-availability"
                    : "book-availability out-of-stock"
                }
              >
                {book.stock > 0 ? `${book.stock} in stock` : "Out of stock"}
              </p>
              <AddToCart bookId={book.id} stock={book.stock} />
            </div>
          </article>
        ) : null}
      </main>
    </>
  );
}
