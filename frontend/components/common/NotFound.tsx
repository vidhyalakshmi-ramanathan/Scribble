"use client";

import { NotFoundProps } from "@/app/lib/props";
import { FileQuestion, ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export default function NotFound({
    title = "Page not found",
    message = "Sorry, we couldn't find the page you're looking for.",
}: NotFoundProps) {
    const router = useRouter();

    return (
        <div className="flex flex-1 items-center justify-center px-4 py-12">
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                    <FileQuestion className="h-6 w-6 text-slate-500" />
                </div>
                <p className="mb-2 text-4xl font-bold text-slate-300">
                    404
                </p>
                <h2 className="text-lg font-semibold text-slate-800">
                    {title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-500">
                    {message}
                </p>
                <button
                    onClick={() => router.push("/")}
                    className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to dashboard
                </button>
            </div>
        </div>
    );
}