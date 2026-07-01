import { Link } from "@tanstack/react-router";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`flex items-center gap-2 font-semibold ${className}`}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground text-sm font-bold">
        E
      </span>
      <span className="tracking-tight">
        Ellprime<span className="text-primary">.</span>
      </span>
    </Link>
  );
}
