import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose prose-zinc max-w-none dark:prose-invert prose-headings:tracking-tight prose-headings:font-semibold prose-a:text-yellow-700 dark:prose-a:text-yellow-400 prose-a:no-underline hover:prose-a:underline prose-img:rounded-xl prose-pre:bg-zinc-950 prose-pre:text-zinc-100 dark:prose-pre:bg-zinc-900">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
