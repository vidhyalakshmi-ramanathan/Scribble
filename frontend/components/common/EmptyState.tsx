"use client";

import { EmptyStateProps } from "@/app/lib/props";
import { FolderOpen } from "lucide-react";

export default function EmptyState({
    title = "Nothing here yet",
    message = "There is no data to display right now.",
    actionLabel,
    onAction,
    variant = "page",
    icon: Icon = FolderOpen,
}: EmptyStateProps) {
    const isPage = variant === "page";

    return (
        <div
            className={
                isPage
                    ? "flex flex-1 items-center justify-center px-4 py-12"
                    : "flex items-center justify-center px-4 py-8"
            }
        >
            <div
                className={`w-full text-center ${
                    isPage
                        ? "max-w-md rounded-xl border border-slate-200 bg-white p-8 shadow-sm"
                        : "max-w-sm"
                }`}
            >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                    <Icon className="h-6 w-6 text-slate-500" />
                </div>
                <h2 className="text-base font-semibold text-slate-800">
                    {title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                    {message}
                </p>
                {actionLabel && onAction && (
                    <button
                        onClick={onAction}
                        className="mt-5 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                    >
                        {actionLabel}
                    </button>
                )}
            </div>
        </div>
    );
}