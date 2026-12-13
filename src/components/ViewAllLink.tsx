import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface ViewAllLinkProps {
  href: string;
  label: string;
}

export default function ViewAllLink({ href, label }: ViewAllLinkProps) {
  return (
    <div className="mt-8 text-center">
      <Link
        href={href}
        className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/5 px-5 py-2.5 text-sm font-semibold text-cyan-300 transition-colors duration-300 hover:border-cyan-300 hover:bg-cyan-400/10 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        {label}
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
