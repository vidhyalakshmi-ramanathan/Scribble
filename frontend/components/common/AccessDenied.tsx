"use client";

import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccessDeniedProps } from "@/app/lib/props";

export default function AccessDenied({
    onGoBack,
}: AccessDeniedProps) {
    return (
        <main className="flex min-h-[60vh] items-center justify-center px-5 py-12">
            <div className="flex max-w-md flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                    <ShieldX size={32} />
                </div>

                <h2 className="mt-5 text-xl font-semibold text-slate-900">
                    Access denied
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                    You don't have permission to access this document.
                    Ask the document owner to share it with you.
                </p>

                <Button
                    onClick={onGoBack}
                    className="mt-6"
                    variant="outline"
                >
                    Go back
                </Button>
            </div>
        </main>
    );
}
