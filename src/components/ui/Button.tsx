import { clsx } from "clsx";
import Link from "next/link";
import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  href?: string;
}

const styles: Record<Variant, string> = {
  primary:
    "bg-brand-teal text-black hover:bg-brand-tealLight shadow-teal",
  secondary:
    "bg-transparent border border-brand-teal text-brand-teal hover:bg-brand-teal/10",
  ghost: "bg-transparent text-white hover:text-brand-teal",
};

export function Button({ variant = "primary", href, className, children, ...props }: ButtonProps) {
  const classes = clsx(
    "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-semibold transition-all duration-200",
    styles[variant],
    className
  );

  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
