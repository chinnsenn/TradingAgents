import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AnalysisTask } from "@/types/analysis";
import { FileText, Brain } from "lucide-react";
import Markdown from "react-markdown";

interface AnalysisResultProps {
  task: AnalysisTask;
}

// 安全地截断长文本
function truncateText(text: string, maxLength: number = 2000): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "... (内容过长，已截断)";
}

// 安全地 stringify，限制大小
function safeStringify(obj: unknown, maxLength: number = 5000): string {
  try {
    const str = JSON.stringify(obj, null, 2);
    return truncateText(str, maxLength);
  } catch {
    return "无法序列化数据";
  }
}

export function AnalysisResult({ task }: AnalysisResultProps) {
  // 任务未完成时不显示
  if (task.status !== "success") {
    return null;
  }

  const { detailed_analysis, agents_results } = task;

  // 如果没有任何分析结果数据，不显示组件
  if (!detailed_analysis && !agents_results) {
    return null;
  }

  // 格式化智能体结果为可展示的条目
  const agentEntries = agents_results
    ? Object.entries(agents_results).filter(([, value]) => {
        // 过滤掉空值和非对象值
        if (!value || typeof value === "string" || typeof value === "number")
          return false;
        return true;
      })
    : [];

  return (
    <div className="space-y-6">
      {/* 详细分析结果 */}
      {detailed_analysis && (
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-blue-400" />
              <CardTitle className="text-lg">详细分析结果</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {Object.entries(detailed_analysis).map(([key, value]) => {
                if (!value) return null;
                const title = key
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase());
                return (
                  <div
                    key={key}
                    className="p-4 rounded-lg bg-secondary/30 border border-border/50"
                  >
                    <h4 className="text-sm font-medium text-foreground/80 mb-2">
                      {title}
                    </h4>
                    {typeof value === "string" ? (
                      <Markdown
                        className="prose prose-sm dark:prose-invert"
                        components={{
                          pre: ({ children }) => (
                            <pre className="bg-secondary/30 rounded-lg p-3 overflow-auto max-h-40">
                              {children}
                            </pre>
                          ),
                          code: ({ children, className }) =>
                            className ? (
                              <code className={className}>{children}</code>
                            ) : (
                              <code className="bg-secondary/50 px-1 py-0.5 rounded text-xs font-mono">
                                {children}
                              </code>
                            ),
                        }}
                      >
                        {truncateText(value, 2000)}
                      </Markdown>
                    ) : typeof value === "object" ? (
                      <pre className="text-xs text-muted-foreground overflow-auto max-h-40 break-all">
                        {safeStringify(value)}
                      </pre>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 智能体分析结果 */}
      {agentEntries.length > 0 && (
        <Card className="glass-card">
          <CardHeader>
            <div className="flex items-center space-x-2">
              <Brain className="h-5 w-5 text-purple-400" />
              <CardTitle className="text-lg">智能体分析结果</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agentEntries.map(([key, value]) => {
                const title = key
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase());
                return (
                  <div
                    key={key}
                    className="p-4 rounded-lg bg-purple-500/5 border border-purple-500/20"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-purple-400">
                        {title}
                      </h4>
                    </div>
                    {typeof value === "string" ? (
                      <Markdown
                        className="prose prose-sm dark:prose-invert"
                        components={{
                          pre: ({ children }) => (
                            <pre className="bg-secondary/30 rounded-lg p-3 overflow-auto max-h-40">
                              {children}
                            </pre>
                          ),
                          code: ({ children, className }) =>
                            className ? (
                              <code className={className}>{children}</code>
                            ) : (
                              <code className="bg-secondary/50 px-1 py-0.5 rounded text-xs font-mono">
                                {children}
                              </code>
                            ),
                        }}
                      >
                        {truncateText(value, 2000)}
                      </Markdown>
                    ) : typeof value === "object" ? (
                      <pre className="text-xs text-muted-foreground overflow-auto max-h-40 break-all">
                        {safeStringify(value)}
                      </pre>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
