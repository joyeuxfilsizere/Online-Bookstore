import { Suspense } from "react";
import Link from "next/link";
import { BookCard } from "@/components/book-card";
import { BookCover } from "@/components/book-cover";
import { ContactForm, NewsletterForm } from "@/components/landing-forms";
import { SiteHeader } from "@/components/site-header";
import { apiGet, type Book, type Category, type PaginatedResponse } from "@/lib/api";

export const instant = false;

const emptyBooks: PaginatedResponse<Book> = {
  count: 0,
  next: null,
  previous: null,
  results: [],
};

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; category?: string }>;
}) {
  const params = await searchParams;
  return (
    <>
      <SiteHeader />
      <Suspense fallback={<LandingLoading />}>
        <HomeContent params={params} />
      </Suspense>
    </>
  );
}

function LandingLoading() {
  return (
    <main className="landing-page landing-loading" aria-busy="true">
      <div className="loading-hero">
        <span className="loading-line loading-line-short" />
        <span className="loading-line loading-line-heading" />
        <span className="loading-line" />
        <span className="loading-button" />
      </div>
      <p className="status" role="status">Loading books and categories...</p>
    </main>
  );
}

async function HomeContent({
  params,
}: {
  params: { search?: string; category?: string };
}) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category) query.set("category", params.category);

  const queryString = query.toString();
  const [bookResult, categoryResult, bestSellerResult] = await Promise.allSettled([
    apiGet<PaginatedResponse<Book>>(
      `/books/?page_size=100${queryString ? `&${queryString}` : ""}`,
    ),
    apiGet<PaginatedResponse<Category>>("/categories/"),
    apiGet<Book[]>("/books/best-sellers/"),
  ]);

  const books = bookResult.status === "fulfilled" ? bookResult.value : emptyBooks;
  const categories =
    categoryResult.status === "fulfilled" ? categoryResult.value.results : [];
  const bestSellers =
    bestSellerResult.status === "fulfilled" ? bestSellerResult.value : [];
  const bookError =
    bookResult.status === "rejected"
      ? getErrorMessage(
          bookResult.reason,
          "The catalogue is unavailable. Make sure the Django API is running.",
        )
      : "";
  const categoryError =
    categoryResult.status === "rejected"
      ? getErrorMessage(categoryResult.reason, "Could not load book categories.")
      : "";
  const bestSellerError =
    bestSellerResult.status === "rejected"
      ? getErrorMessage(
          bestSellerResult.reason,
          "Could not load best-selling books.",
        )
      : "";
  const contactEmail = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  const contactPhone = process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim();
  const socialLinks = [
    { name: "Instagram", url: process.env.NEXT_PUBLIC_INSTAGRAM_URL?.trim() },
    { name: "Facebook", url: process.env.NEXT_PUBLIC_FACEBOOK_URL?.trim() },
  ];

  return (
    <main>
        <div className="landing-page">
          <section className="landing-hero">
            <div className="landing-hero-copy">
              <p className="eyebrow">A world between the covers</p>
              <h1>Expand your world. One book at a time.</h1>
              <p className="landing-intro">
                Find your next favorite read from a thoughtful collection of
                stories, ideas, and voices.
              </p>
              <div className="landing-hero-actions">
                <Link
                  className="landing-button landing-button-primary"
                  href="/#books"
                >
                  Explore Books
                </Link>
                <Link
                  className="landing-button landing-button-secondary"
                  href="/#books"
                >
                  Shop Now
                </Link>
              </div>
              <form className="search landing-search" action="/#books">
                <input
                  name="search"
                  defaultValue={params.search ?? ""}
                  placeholder="Search books or authors"
                  aria-label="Search books or authors"
                />
                <button type="submit">Search</button>
              </form>
              <div className="hero-note">
                <span className="hero-note-mark">{books.count}</span>
                <span>
                  {books.count === 1 ? "Book to discover" : "Books to discover"}
                  <br />
                  and more on the way
                </span>
              </div>
            </div>
            <div className="landing-hero-art" aria-label="Featured books">
              <div className="hero-art-copy">
                <span>Find a story</span>
                <strong>that stays<br />with you.</strong>
                <i aria-hidden="true" />
              </div>
              {books.results[0] ? (
                <BookCover
                  coverUrl={books.results[0].cover_url}
                  isbn={books.results[0].isbn}
                  title={books.results[0].title}
                  className="hero-cover"
                  priority
                />
              ) : null}
              {books.results[1] ? (
                <BookCover
                  coverUrl={books.results[1].cover_url}
                  isbn={books.results[1].isbn}
                  title={books.results[1].title}
                  className="hero-cover hero-cover-secondary"
                  priority
                />
              ) : null}
              <span className="hero-art-caption">READ · IMAGINE · GROW</span>
            </div>
          </section>

          <section
            className="landing-section featured-section"
            id="featured-books"
            aria-labelledby="featured-heading"
          >
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Handpicked for you</p>
                <h2 id="featured-heading">Featured Books</h2>
              </div>
              <Link className="section-link" href="/#books">
                View catalogue <span aria-hidden="true">→</span>
              </Link>
            </div>
            {books.results.length ? (
              <div className="featured-books-grid">
                {books.results.slice(0, 4).map((book) => (
                  <BookCard key={book.id} book={book} variant="featured" />
                ))}
              </div>
            ) : (
              <p className="landing-state">
                {bookError
                  ? "Featured books will appear when the catalogue is available."
                  : "No books are featured yet. Please check back soon."}
              </p>
            )}

            {books.results[0] ? (
              <section className="monthly-pick" aria-label="This month's pick">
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
                  <p>
                    {books.results[0].description ||
                      "Discover this title from our current collection."}
                  </p>
                  <strong>{Number(books.results[0].price).toLocaleString()} RWF</strong>
                  <Link className="monthly-button" href={`/books/${books.results[0].id}`}>
                    View details
                  </Link>
                </div>
                <div className="monthly-decoration" aria-hidden="true">B</div>
              </section>
            ) : null}

            <section
              className="landing-catalogue"
              id="books"
              aria-labelledby="books-heading"
            >
              <div className="section-title-row popular-heading">
                <div>
                  <p className="eyebrow">Your next chapter</p>
                  <h2 id="books-heading">
                    {params.search ? "Search Results" : "Browse All Books"}
                  </h2>
                </div>
                <span className="popular-count">{books.count} titles</span>
              </div>
              {bookError ? (
                <p className="landing-state landing-state-error" role="alert">
                  The catalogue is unavailable. Make sure the Django API is running.
                </p>
              ) : null}
              <nav className="category-tabs" aria-label="Filter books by category">
                <Link
                  className={!params.category ? "selected" : ""}
                  href="/#books"
                >
                  All books
                </Link>
                {categories.map((category) => (
                  <Link
                    className={params.category === category.slug ? "selected" : ""}
                    href={`/?category=${encodeURIComponent(category.slug)}#books`}
                    key={category.id}
                  >
                    {category.name}
                  </Link>
                ))}
              </nav>
              <form className="search popular-search" action="/#books">
                <input
                  name="search"
                  defaultValue={params.search ?? ""}
                  placeholder="Search title, author, or ISBN"
                  aria-label="Search title, author, or ISBN"
                />
                {params.category ? (
                  <input type="hidden" name="category" value={params.category} />
                ) : null}
                <button type="submit">Search</button>
              </form>
              {books.results.length ? (
                <div className="popular-books-grid">
                  {books.results.map((book) => (
                    <BookCard key={book.id} book={book} variant="compact" />
                  ))}
                </div>
              ) : !bookError ? (
                <p className="landing-state">No books matched your search or category.</p>
              ) : null}
            </section>
          </section>

          <section
            className="landing-section category-section"
            id="categories"
            aria-labelledby="categories-heading"
          >
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Find your next read</p>
                <h2 id="categories-heading">Browse Categories</h2>
              </div>
            </div>
            {categoryError ? (
              <p className="landing-state landing-state-error" role="alert">
                Categories are temporarily unavailable.
              </p>
            ) : categories.length ? (
              <div className="category-card-grid">
                {categories.map((category) => (
                  <Link
                    className="category-card"
                    href={`/?category=${encodeURIComponent(category.slug)}#books`}
                    key={category.id}
                  >
                    <span className="category-card-mark" aria-hidden="true">B</span>
                    <span>
                      <strong>{category.name}</strong>
                      <small>Explore this category</small>
                    </span>
                    <span className="category-card-arrow" aria-hidden="true">→</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="landing-state">No categories are available yet.</p>
            )}
          </section>

          <section
            className="landing-section best-seller-section"
            id="best-sellers"
            aria-labelledby="best-sellers-heading"
          >
            <div className="section-title-row">
              <div>
                <p className="eyebrow">Reader favorites</p>
                <h2 id="best-sellers-heading">Best-Selling Books</h2>
              </div>
            </div>
            {bestSellerError ? (
              <p className="landing-state landing-state-error" role="alert">
                Best-seller rankings could not be loaded.
              </p>
            ) : bestSellers.length ? (
              <div className="best-seller-grid">
                {bestSellers.map((book) => (
                  <BookCard key={book.id} book={book} variant="featured" />
                ))}
              </div>
            ) : (
              <p className="landing-state">
                No qualifying sales have been recorded yet. Best sellers will
                appear when paid or fulfilled orders are recorded.
              </p>
            )}
          </section>

          <section
            className="landing-about"
            id="about"
            aria-labelledby="about-heading"
          >
            <div>
              <p className="eyebrow">A little about us</p>
              <h2 id="about-heading">Good books, made easier to find.</h2>
            </div>
            <p>
              BookStore brings a thoughtfully organized collection of books
              into one convenient place. Browse by category, find titles that
              interest you, and keep track of your orders from your account.
            </p>
          </section>

          <section
            className="landing-section contact-section"
            id="contact"
            aria-labelledby="contact-heading"
          >
            <div className="section-title-row">
              <div>
                <p className="eyebrow">We would like to hear from you</p>
                <h2 id="contact-heading">Contact Us</h2>
              </div>
            </div>
            <div className="contact-layout">
              <div className="contact-details">
                <h3>Get in touch</h3>
                <p>Questions about the catalogue or an order? Send us a message.</p>
                <dl>
                  <div>
                    <dt>Email</dt>
                    <dd>
                      {contactEmail ? (
                        <a href={`mailto:${contactEmail}`}>{contactEmail}</a>
                      ) : (
                        "Contact email will be added soon."
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt>Phone</dt>
                    <dd>
                      {contactPhone ? (
                        <a href={`tel:${contactPhone}`}>{contactPhone}</a>
                      ) : (
                        "Contact phone will be added soon."
                      )}
                    </dd>
                  </div>
                </dl>
              </div>
              <ContactForm />
            </div>
          </section>

          <section className="newsletter-section" aria-labelledby="newsletter-heading">
            <div>
              <p className="eyebrow">A note for your next chapter</p>
              <h2 id="newsletter-heading">Get bookstore updates</h2>
              <p>Newsletter sign-up is a preview and is not connected yet.</p>
            </div>
            <NewsletterForm />
          </section>

          <footer className="landing-footer">
            <div className="footer-brand">
              <Link className="brand" href="/#home">BookStore</Link>
              <p>Find your next favorite read.</p>
            </div>
            <div className="footer-column">
              <h2>Explore</h2>
              <Link href="/#books">Books</Link>
              <Link href="/#categories">Categories</Link>
              <Link href="/#best-sellers">Best Sellers</Link>
            </div>
            <div className="footer-column">
              <h2>BookStore</h2>
              <Link href="/#about">About Us</Link>
              <Link href="/#contact">Contact Us</Link>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/terms">Terms and Conditions</Link>
            </div>
            <div className="footer-column">
              <h2>Follow</h2>
              {socialLinks.map((social) =>
                social.url ? (
                  <a
                    href={social.url}
                    key={social.name}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {social.name}
                  </a>
                ) : (
                  <span className="footer-placeholder" key={social.name}>
                    {social.name} (not configured)
                  </span>
                ),
              )}
            </div>
            <p className="footer-copyright">
              © BookStore. All rights reserved.
            </p>
          </footer>
        </div>
    </main>
  );
}
