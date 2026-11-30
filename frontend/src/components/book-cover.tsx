"use client";

import Image from "next/image";
import { useState } from "react";

export function BookCover({
  isbn,
  title,
  className = "",
}: {
  isbn: string | null;
  title: string;
  className?: string;
}) {
  const localCovers: Record<string, string> = {
    "9780435902849": "/river-between-cover.svg",
    "9780486290726": "/story-my-life-cover.svg",
  };
  const coverIsbn =
    isbn === "9781524763137" ? "9781524763138" : isbn;
  const [unavailable, setUnavailable] = useState(
    !coverIsbn || Boolean(isbn && localCovers[isbn]),
  );
  const src = isbn && localCovers[isbn]
    ? localCovers[isbn]
    : coverIsbn && !unavailable
      ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(coverIsbn)}-M.jpg?default=false`
      : "/book-cover-fallback.svg";

  return (
    <div className={`book-cover ${className}`.trim()}>
      <Image
        src={src}
        alt={`Cover of ${title}`}
        fill
        sizes="(max-width: 620px) 140px, 112px"
        unoptimized
        onError={() => setUnavailable(true)}
      />
    </div>
  );
}
