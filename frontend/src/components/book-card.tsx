import Link from "next/link";
import type { Book } from "@/lib/api";
import { formatRwf } from "@/lib/api";
import { AddToCart } from "@/components/add-to-cart";
import { BookCover } from "@/components/book-cover";

export function BookCard({
  book,
  variant = "standard",
}: {
  book: Book;
  variant?: "standard" | "compact" | "featured";
}) {
  return (
    <article
      className={`book-card book-card-${variant}`}
      aria-label={`${book.title} by ${book.author}`}
    >
      <BookCover
        coverUrl={book.cover_url}
        isbn={book.isbn}
        title={book.title}
        className="book-card-cover"
      />
      <div className="book-content">
        <span className="category">{book.category.name}</span>
        <h2>{book.title}</h2>
        <p className="author">by {book.author}</p>
        <p className="description">{book.description}</p>
        <div className="book-footer">
          <strong>{formatRwf(book.price)}</strong>
          <span className={book.stock > 0 ? "book-availability" : "book-availability out-of-stock"}>
            {book.stock > 0 ? `${book.stock} in stock` : "Out of stock"}
          </span>
          <div className="book-card-actions">
            <Link className="book-details-link" href={`/books/${book.id}`}>
              View Details
            </Link>
            <AddToCart bookId={book.id} stock={book.stock} />
          </div>
        </div>
      </div>
    </article>
  );
}
