"use client";

import { ErrorStateProps } from "@/app/lib/props";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function ErrorState({
    title = "Something went wrong",
    message = "We couldn't complete your request. Please try again.",
    onRetry,
}: ErrorStateProps) {
    return (
        <div className="flex flex-1 items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50">
                    <AlertCircle className="h-6 w-6 text-red-500" />
                </div>

                <h2 className="text-lg font-semibold text-slate-800">
                    {title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                    {message}
                </p>

                {onRetry && (
                    <button
                        onClick={onRetry}
                        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                    >
                        <RefreshCw className="h-4 w-4" />
                        Try again
                    </button>
                )}
            </div>
        </div>
    );
}