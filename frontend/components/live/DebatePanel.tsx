"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import type { DebatePanelData } from "@/types/analysis";
import { ChevronDown, ChevronUp, MessageSquare, Gavel } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DebatePanelProps {
  data: DebatePanelData | null;
  isLoading?: boolean;
  className?: string;
}

export function DebatePanel({ data, isLoading, className }: DebatePanelProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(
    "investment",
  );

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  if (isLoading) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            辩论过程
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-20 bg-secondary/30 rounded-lg" />
            <div className="h-20 bg-secondary/30 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || (!data.investment && !data.risk)) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            辩论过程
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">暂无辩论数据</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageSquare className="h-4 w-4" />
          辩论过程
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* 投资辩论 */}
        {data.investment && (
          <DebateSection
            title="投资决策辩论"
            count={data.investment.count}
            isExpanded={expandedSection === "investment"}
            onToggle={() => toggleSection("investment")}
            bullItems={data.investment.bull}
            bearItems={data.investment.bear}
            judge={data.investment.judge}
          />
        )}

        {/* 风险辩论 */}
        {data.risk && (
          <DebateSection
            title="风险评估辩论"
            count={data.risk.count}
            isExpanded={expandedSection === "risk"}
            onToggle={() => toggleSection("risk")}
            bullItems={data.risk.risky}
            bearItems={data.risk.safe}
            neutralItems={data.risk.neutral}
            judge={data.risk.judge}
          />
        )}
      </CardContent>
    </Card>
  );
}

interface DebateSectionProps {
  title: string;
  count: number;
  isExpanded: boolean;
  onToggle: () => void;
  bullItems: Array<{ speaker: string; content: string }>;
  bearItems: Array<{ speaker: string; content: string }>;
  neutralItems?: Array<{ speaker: string; content: string }>;
  judge: string;
}

function DebateSection({
  title,
  count,
  isExpanded,
  onToggle,
  bullItems,
  bearItems,
  neutralItems,
  judge,
}: DebateSectionProps) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-3 bg-secondary/20 hover:bg-secondary/30 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{title}</span>
          <Badge variant="outline" className="text-xs">
            {count} 轮
          </Badge>
        </div>
        {isExpanded ? (
          <ChevronUp className="h-4 w-4" />
        ) : (
          <ChevronDown className="h-4 w-4" />
        )}
      </button>

      {isExpanded && (
        <div className="p-3 space-y-3">
          {/* 多方/激进方观点 */}
          <DebateSubsection
            title="多方观点"
            items={bullItems}
            accentColor="text-green-500"
            borderColor="border-green-500/30"
            bgColor="bg-green-500/5"
          />

          {/* 空方/保守方观点 */}
          <DebateSubsection
            title="空方观点"
            items={bearItems}
            accentColor="text-red-500"
            borderColor="border-red-500/30"
            bgColor="bg-red-500/5"
          />

          {/* 中立方观点（如果有） */}
          {neutralItems && neutralItems.length > 0 && (
            <DebateSubsection
              title="中立方观点"
              items={neutralItems}
              accentColor="text-yellow-500"
              borderColor="border-yellow-500/30"
              bgColor="bg-yellow-500/5"
            />
          )}

          {/* 裁判决策 */}
          {judge && (
            <div className="flex items-start gap-2 p-3 bg-primary/5 rounded-lg border border-primary/20">
              <Gavel className="h-4 w-4 mt-0.5 text-primary" />
              <div>
                <p className="text-xs font-medium text-primary">裁判决策</p>
                <p className="text-sm mt-1">{judge}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface DebateSubsectionProps {
  title: string;
  items: Array<{ speaker: string; content: string }>;
  accentColor: string;
  borderColor: string;
  bgColor: string;
}

function DebateSubsection({
  title,
  items,
  accentColor,
  borderColor,
  bgColor,
}: DebateSubsectionProps) {
  if (!items || items.length === 0) return null;

  return (
    <div className={cn("rounded-lg border p-3", borderColor, bgColor)}>
      <p className={cn("text-xs font-medium mb-2", accentColor)}>{title}</p>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={index} className="text-sm">
            <span className="font-medium text-muted-foreground">
              {item.speaker}:
            </span>
            <Markdown
              remarkPlugins={[remarkGfm]}
              className="prose prose-sm dark:prose-invert mt-1"
              components={{
                pre: ({ children }) => (
                  <pre className="bg-secondary/30 rounded-lg p-2 overflow-auto max-h-32">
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
              {item.content}
            </Markdown>
          </div>
        ))}
      </div>
    </div>
  );
}
