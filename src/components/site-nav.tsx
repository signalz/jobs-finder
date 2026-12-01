import Link from "next/link";

export function SiteNav() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <nav className="mx-auto flex w-full max-w-3xl items-center gap-6 px-4 py-3 text-sm">
        <Link href="/" className="font-semibold">
          Jobs Finder
        </Link>
        <Link
          href="/profile"
          className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Profile
        </Link>
      </nav>
    </header>
  );
}
