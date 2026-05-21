import Link from "next/link";

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="border-b border-zinc-200 bg-white px-6 py-4 dark:bg-zinc-900 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-4">
        <div>
          {back && (
            <Link
              href={back.href}
              className="text-xs text-zinc-500 hover:underline"
            >
              ← {back.label}
            </Link>
          )}
          <h1 className="text-xl font-semibold">{title}</h1>
          {description && (
            <p className="text-sm text-zinc-500 mt-0.5">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
