"use client";

import { LoadingStateProps } from "@/app/lib/props";
import { LoaderCircle } from "lucide-react";

export default function LoadingState({
    message = "Loading...",
}: LoadingStateProps) {
    return (
        <div className="flex flex-1 items-center justify-center px-4 py-12">
            <div className="flex flex-col items-center gap-3">
                <LoaderCircle className="h-8 w-8 animate-spin text-slate-700" />

                <p className="text-sm text-slate-500">
                    {message}
                </p>
            </div>
        </div>
    );
}