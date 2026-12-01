"use client";

import Image from "next/image";
import { useState } from "react";

export function BookCover({
  isbn,
  title,
  coverUrl,
  className = "",
  priority = false,
}: {
  isbn: string | null;
  title: string;
  coverUrl?: string;
  className?: string;
  priority?: boolean;
}) {
  const localCovers: Record<string, string> = {
    "9780435902849": "/river-between-cover.svg",
    "9780486290726": "/story-my-life-cover.svg",
  };
  const coverIsbn =
    isbn === "9781524763137" ? "9781524763138" : isbn;
  const isbnCover = isbn && localCovers[isbn]
    ? localCovers[isbn]
    : coverIsbn
      ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(coverIsbn)}-M.jpg?default=false`
      : "/book-cover-fallback.svg";
  const storedCover = coverUrl && coverUrl !== "/images/book-placeholder.svg"
    ? coverUrl
    : null;
  const preferredCover = storedCover ?? isbnCover;
  const fallbackCover =
    storedCover && storedCover !== isbnCover
      ? isbnCover
      : "/book-cover-fallback.svg";
  const [failedPreferredCover, setFailedPreferredCover] = useState<
    string | null
  >(null);
  const [failedFallbackCover, setFailedFallbackCover] = useState<string | null>(
    null,
  );
  const src =
    failedPreferredCover === preferredCover
      ? failedFallbackCover === fallbackCover
        ? "/book-cover-fallback.svg"
        : fallbackCover
      : preferredCover;

  return (
    <div className={`book-cover ${className}`.trim()}>
      <Image
        src={src}
        alt={`Cover of ${title}`}
        fill
        priority={priority}
        sizes="(max-width: 620px) 140px, 112px"
        unoptimized
        onError={() => {
          if (src === preferredCover) setFailedPreferredCover(preferredCover);
          else setFailedFallbackCover(fallbackCover);
        }}
      />
    </div>
  );
}
