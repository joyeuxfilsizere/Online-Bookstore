import type { Book } from "@/lib/api";
import { formatRwf } from "@/lib/api";
import { AddToCart } from "@/components/add-to-cart";
import { BookCover } from "@/components/book-cover";

export function BookCard({
  book,
  variant = "standard",
}: {
  book: Book;
  variant?: "standard" | "compact";
}) {
  return (
    <article className={`book-card ${variant === "compact" ? "book-card-compact" : ""}`}>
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
          <span>{book.stock > 0 ? `${book.stock} in stock` : "Out of stock"}</span>
          <AddToCart bookId={book.id} stock={book.stock} />
        </div>
      </div>
    </article>
  );
}
