"use client";

import { Component, ReactNode } from "react";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: { componentStack: string }) {
        console.error("ErrorBoundary caught:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback || (
                <div className="p-6 text-center border rounded-lg bg-background shadow-sm my-4">
                    <h2 className="text-xl font-bold text-red-500 mb-2">出错了</h2>
                    <p className="text-sm text-muted-foreground">
                        {this.state.error?.message || "发生了一个未知错误"}
                    </p>
                    <button
                        className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90 text-sm font-medium"
                        onClick={() => this.setState({ hasError: false })}
                    >
                        重试
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
