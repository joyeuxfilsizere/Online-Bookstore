import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLDivElement>;

export function Card({ className = "", ...props }: CardProps) {
  return <section className={`shadcn-card ${className}`.trim()} {...props} />;
}

export function CardHeader({ className = "", ...props }: CardProps) {
  return <div className={`shadcn-card-header ${className}`.trim()} {...props} />;
}

export function CardTitle({
  className = "",
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={`shadcn-card-title ${className}`.trim()} {...props} />;
}

export function CardDescription({
  className = "",
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={`shadcn-card-description ${className}`.trim()} {...props} />;
}

export function CardContent({ className = "", ...props }: CardProps) {
  return <div className={`shadcn-card-content ${className}`.trim()} {...props} />;
}
