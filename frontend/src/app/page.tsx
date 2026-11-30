import { apiGet, type Book, type Category, type PaginatedResponse } from "@/lib/api";
import { BookCard } from "@/components/book-card";
import { SiteHeader } from "@/components/site-header";
import { BookCover } from "@/components/book-cover";
import Link from "next/link";

export const instant = false;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string }>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);

  let books: PaginatedResponse<Book>;
  let categories: Category[] = [];
  let error = "";

  try {
    [books, { results: categories }] = await Promise.all([
      apiGet<PaginatedResponse<Book>>(
        `/books/${query.size ? `?${query.toString()}` : ""}`,
      ),
      apiGet<PaginatedResponse<Category>>("/categories/"),
    ]);
  } catch {
    books = { count: 0, next: null, previous: null, results: [] };
    error = "The catalogue is unavailable. Make sure the Django API is running.";
  }

  return (
    <main>
      <SiteHeader />

      {error ? <p className="status error">{error}</p> : null}
      {!error && books.results.length ? (
        <div className="landing-page">
          <section className="landing-hero">
            <div className="landing-hero-copy">
              <p className="eyebrow">A world between the covers</p>
              <h1>Expand your world. One book at a time.</h1>
              <p className="landing-intro">
                Find your next favorite read from a thoughtful collection of
                stories, ideas, and voices.
              </p>
              <form className="search landing-search" action="/">
                <input
                  name="search"
                  defaultValue={params.search ?? ""}
                  placeholder="Search books or authors"
                  aria-label="Search books"
                />
                <button type="submit">Search</button>
              </form>
              <div className="hero-note">
                <span className="hero-note-mark">12</span>
                <span>Books to discover<br />and more on the way</span>
              </div>
            </div>
            <div className="landing-hero-art" aria-label="Featured books">
              <div className="hero-art-copy">
                <span>Find a story</span>
                <strong>that stays<br />with you.</strong>
                <i aria-hidden="true" />
              </div>
              <BookCover
                coverUrl={books.results[0].cover_url}
                isbn={books.results[0].isbn}
                title={books.results[0].title}
                className="hero-cover"
              />
              {books.results[1] ? (
                <BookCover
                  coverUrl={books.results[1].cover_url}
                  isbn={books.results[1].isbn}
                  title={books.results[1].title}
                  className="hero-cover hero-cover-secondary"
                />
              ) : null}
              <span className="hero-art-caption">READ · IMAGINE · GROW</span>
            </div>
          </section>

          <section className="landing-section featured-section">
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Handpicked for you</p>
                <h2>Featured books</h2>
              </div>
              <a href="#popular-books" className="section-link">View all books <span aria-hidden="true">→</span></a>
            </div>
            <div className="featured-books-grid">
              {books.results.slice(0, 4).map((book) => (
                <article className="featured-book" key={book.id}>
                  <BookCover
                    coverUrl={book.cover_url}
                    isbn={book.isbn}
                    title={book.title}
                    className="featured-cover"
                  />
                  <div className="featured-book-info">
                    <span>{book.category.name}</span>
                    <h3>{book.title}</h3>
                    <p>by {book.author}</p>
                    <strong>{Number(book.price).toLocaleString()} RWF</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {books.results[0] ? (
            <section className="monthly-pick">
              <div className="monthly-cover-wrap">
                <BookCover
                  coverUrl={books.results[0].cover_url}
                  isbn={books.results[0].isbn}
                  title={books.results[0].title}
                  className="monthly-cover"
                />
              </div>
              <div className="monthly-copy">
                <p className="eyebrow">This month’s pick</p>
                <h2>{books.results[0].title}</h2>
                <p className="monthly-author">by {books.results[0].author}</p>
                <p>{books.results[0].description}</p>
                <strong>{Number(books.results[0].price).toLocaleString()} RWF</strong>
                <a href="#popular-books" className="monthly-button">Explore the collection</a>
              </div>
              <div className="monthly-decoration" aria-hidden="true">B</div>
            </section>
          ) : null}

          <section className="landing-section popular-section" id="popular-books">
            <div className="section-title-row popular-heading">
              <div>
                <p className="eyebrow">Your next chapter</p>
                <h2>{params.search ? "Search results" : "Popular books"}</h2>
              </div>
              <span className="popular-count">{books.count} titles</span>
            </div>
            <nav className="category-tabs" aria-label="Filter by category">
              <Link className={!params.category ? "selected" : ""} href="/">
                All books
              </Link>
              {categories.map((category) => (
                <Link
                  className={params.category === category.slug ? "selected" : ""}
                  href={`/?category=${encodeURIComponent(category.slug)}`}
                  key={category.id}
                >
                  {category.name}
                </Link>
              ))}
            </nav>
            <form className="search popular-search" action="/">
              <input
                name="search"
                defaultValue={params.search ?? ""}
                placeholder="Search title, author, or ISBN"
                aria-label="Search books"
              />
              {params.category ? <input type="hidden" name="category" value={params.category} /> : null}
              <button type="submit">Search</button>
            </form>
            {books.results.length ? (
              <div className="popular-books-grid">
                {books.results.map((book) => (
                  <BookCard key={book.id} book={book} variant="compact" />
                ))}
              </div>
            ) : (
              <p className="status">No books matched your search.</p>
            )}
          </section>
        </div>
      ) : !error ? (
        <p className="status">No books matched your search.</p>
      ) : null}
    </main>
  );
}
