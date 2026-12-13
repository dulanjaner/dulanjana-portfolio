import type { Profile } from "@/types/database";

export default function Footer({ profile }: { profile: Profile }) {
  return (
    <footer className="relative border-t border-white/10 bg-slate-950/90 px-4 py-5 sm:px-6 sm:py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-2 text-center sm:flex-row sm:gap-3">
        <p className="text-xs text-gray-400 sm:text-sm">
          © {new Date().getFullYear()}{" "}
          <span className="font-medium text-white">
            {profile.full_name}
          </span>
          . All rights reserved.
        </p>
      </div>
    </footer>
  );
}