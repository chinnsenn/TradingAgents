"use client";

import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/analysis";
import { MessageSquare, User, Bot, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Markdown from "react-markdown";

interface MessagesPanelProps {
  messages: ChatMessage[];
  isLoading?: boolean;
  className?: string;
}

export function MessagesPanel({
  messages,
  isLoading,
  className,
}: MessagesPanelProps) {
  if (isLoading) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            消息历史
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 animate-pulse">
            <div className="h-16 bg-secondary/30 rounded-lg" />
            <div className="h-16 bg-secondary/30 rounded-lg" />
            <div className="h-16 bg-secondary/30 rounded-lg" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!messages || messages.length === 0) {
    return (
      <Card className={cn("glass-card", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <MessageSquare className="h-4 w-4" />
            消息历史
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">暂无消息记录</p>
        </CardContent>
      </Card>
    );
  }

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "user":
        return <User className="h-4 w-4" />;
      case "assistant":
        return <Bot className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getRoleColor = (role: string): string => {
    switch (role) {
      case "user":
        return "bg-blue-500/10 border-blue-500/30";
      case "assistant":
        return "bg-green-500/10 border-green-500/30";
      default:
        return "bg-gray-500/10 border-gray-500/30";
    }
  };

  const getRoleLabel = (role: string): string => {
    switch (role) {
      case "user":
        return "用户";
      case "assistant":
        return "助手";
      case "system":
        return "系统";
      default:
        return role;
    }
  };

  return (
    <Card className={cn("glass-card", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <MessageSquare className="h-4 w-4" />
          消息历史
          <span className="text-xs text-muted-foreground ml-1">
            ({messages.length})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-80 overflow-y-auto">
          {messages.map((message, index) => (
            <div
              key={index}
              className={cn(
                "flex gap-3 p-3 rounded-lg border",
                getRoleColor(message.role),
              )}
            >
              <div className="flex-shrink-0 mt-0.5">
                {getRoleIcon(message.role)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-medium">
                    {getRoleLabel(message.role)}
                  </span>
                </div>
                <Markdown
                  className="prose prose-sm dark:prose-invert"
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
                  {message.content}
                </Markdown>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
