"use client";

import Image from "next/image";
import { useState } from "react";

export function Avatar({ name, src }: { name: string; src?: string }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "U";

  return (
    <span className="account-avatar" aria-hidden="true">
      {src && !imageFailed ? (
        <Image
          src={src}
          alt=""
          width={36}
          height={36}
          unoptimized
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
