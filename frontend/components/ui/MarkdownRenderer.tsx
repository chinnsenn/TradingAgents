import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

export function MarkdownRenderer({
  content,
  className,
}: MarkdownRendererProps) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      className={cn("prose prose-sm dark:prose-invert max-w-none", className)}
      components={{
        // 表格容器 - 支持横向滚动
        table: ({ children }) => (
          <div className="overflow-x-auto my-4 rounded-lg border border-border/50">
            <table className="min-w-full divide-y divide-border">
              {children}
            </table>
          </div>
        ),
        // 表头样式
        thead: ({ children }) => (
          <thead className="bg-secondary/30">{children}</thead>
        ),
        // 表身样式
        tbody: ({ children }) => (
          <tbody className="divide-y divide-border bg-background/50">
            {children}
          </tbody>
        ),
        // 行样式
        tr: ({ children }) => (
          <tr className="hover:bg-secondary/10">{children}</tr>
        ),
        // 表头单元格
        th: ({ children }) => (
          <th className="px-4 py-2 text-left text-xs font-semibold tracking-wider">
            {children}
          </th>
        ),
        // 表格单元格
        td: ({ children }) => <td className="px-4 py-2 text-sm">{children}</td>,
        // 代码块
        pre: ({ children }) => (
          <pre className="bg-secondary/30 rounded-lg p-3 overflow-auto max-h-40">
            {children}
          </pre>
        ),
        // 内联代码
        code: ({ children, className }) =>
          className ? (
            <code className={className}>{children}</code>
          ) : (
            <code className="bg-secondary/50 px-1.5 py-0.5 rounded text-xs font-mono">
              {children}
            </code>
          ),
        // 引用块
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-primary/30 pl-4 italic my-2 text-muted-foreground">
            {children}
          </blockquote>
        ),
        // 标题样式
        h1: ({ children }) => (
          <h1 className="text-lg font-bold mt-4 mb-2">{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-base font-bold mt-3 mb-2">{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-sm font-semibold mt-2 mb-1">{children}</h3>
        ),
        h4: ({ children }) => (
          <h4 className="text-sm font-medium mt-2 mb-1">{children}</h4>
        ),
        h5: ({ children }) => (
          <h5 className="text-sm font-medium mt-2 mb-1">{children}</h5>
        ),
        h6: ({ children }) => (
          <h6 className="text-sm font-medium mt-2 mb-1">{children}</h6>
        ),
      }}
    >
      {content}
    </Markdown>
  );
}
