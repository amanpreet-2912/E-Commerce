import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function LogoMark({ className }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-9 shrink-0", className)} aria-hidden="true">
      <defs>
        <linearGradient id="bz-logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6197a" />
          <stop offset="1" stopColor="#ff8a00" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#bz-logo-g)" />
      <path d="M22 24v-3a10 10 0 0 1 20 0v3" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      <path d="M16 24h32l-2.5 26a4 4 0 0 1-4 3.6H22.5a4 4 0 0 1-4-3.6z" fill="#fff" />
      <text
        x="32"
        y="47"
        textAnchor="middle"
        fontFamily="Arial Black, Arial, sans-serif"
        fontWeight="900"
        fontSize="20"
        fill="#e6197a"
      >
        B
      </text>
    </svg>
  );
}

export default function Logo({ to = "/", className, light = false, markClassName }) {
  return (
    <Link to={to} className={cn("flex items-center gap-2 shrink-0", className)} aria-label="Bazaaro home">
      <LogoMark className={markClassName} />
      <span
        className={cn(
          "font-display text-2xl font-extrabold tracking-tight",
          light ? "text-white" : "text-brand",
        )}
      >
        Bazaaro
      </span>
    </Link>
  );
}
