"use client";

import Link from "next/link";
import { Search, FileText, Clock3, Users, ExternalLink, MoreVertical, FolderMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useAppShell } from "@/components/layouts/AppShellContent";
import { useAuth } from "../lib/authContext";
import { useCallback, useEffect, useState } from "react";
import { Roles, SharedDocument, SharedDocumentsResponse } from "../lib/types";
import { getSharedDocuments, removeSharedDocument } from "../lib/doc";
import { formatRelativeTime, getRoleStyle } from "../lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import EmptyState from "@/components/common/EmptyState";
import LoadingState from "@/components/common/LoadingState";
import ErrorState from "@/components/common/ErrorState";
import { getErrorMessage } from "../lib/error";

export default function SharedPage() {
    const { token } = useAuth();
    const { searchQuery, setSearchQuery } = useAppShell();

    const [documents, setDocuments] = useState<SharedDocument[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedDocument, setSelectedDocument] = useState<SharedDocument | null>(null);
    const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);
    const [isRemoving, setIsRemoving] = useState(false);

    const handleRemoveDocument = async () => {
        if (!token || !selectedDocument || isRemoving) return;

        try {
            setIsRemoving(true);

            await removeSharedDocument(selectedDocument.documentID,token);

            setDocuments((previous) =>
                previous.filter(
                    (doc) =>
                        doc.documentID !== selectedDocument.documentID
                )
            );

            setShowRemoveConfirm(false);
            setSelectedDocument(null);

            toast.success("Document removed from your workspace.");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to remove shared document."));
        } finally {
            setIsRemoving(false);
        }
    }

    const fetchSharedDocuments = useCallback(async () => {
        if (!token) return;

        try {
            setIsLoading(true);
            setError(null);

            const result = await getSharedDocuments(token);
            setDocuments(result.sharedDocuments);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Failed to load shared documents.");
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchSharedDocuments();
    }, [fetchSharedDocuments]);

    const filteredDocuments = documents.filter((doc) =>
        `${doc.title} ${doc.sharedBy} ${doc.category}`
            .toLowerCase()
            .includes(searchQuery.trim().toLowerCase())
    );

    if (!token) return null;

    if (isLoading) {
        return <LoadingState message="Loading shared documents..." />;
    }

    if (error) {
        return (
            <ErrorState
                title="Unable to load shared documents"
                message={error}
                onRetry={fetchSharedDocuments}
            />
        );
    }

    return (
    <main className="w-full flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-slate-800">
                    Shared With Me
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    Documents your teammates have shared with you.
                </p>
            </div>

            <div className="relative mb-6">
                <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <Input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search documents or owners..."
                    aria-label="Search shared documents"
                    className="h-12 border-slate-200 bg-white pl-11"
                />
            </div>
                
            <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800">
                    Shared documents
                </h2>
                <Badge variant="secondary">
                    {filteredDocuments.length}{" "}
                    {filteredDocuments.length === 1 ? "document" : "documents"}
                </Badge>
            </div>
            
            <Card className="gap-0 overflow-hidden rounded-xl border-slate-200 py-0 shadow-sm">
                <CardContent className="max-h-[60vh] overflow-y-auto p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {filteredDocuments.length > 0 ? (                 
                        filteredDocuments.map((doc, index) => (
                            <div
                                key={doc.documentID}
                                className={`flex items-center gap-3 p-4 transition hover:bg-slate-50 sm:gap-4 sm:p-5 ${
                                    index < filteredDocuments.length - 1
                                        ? "border-b border-slate-100"
                                        : ""
                                }`}
                            >
                                <Link
                                    href={`/documents/${doc.documentID}?from=shared`}
                                    className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4"
                                >
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <FileText size={21} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium text-slate-800">
                                            {doc.title}
                                        </p>

                                        <p className="mt-1 truncate text-xs text-slate-500">
                                            {doc.category} · Shared by {doc.sharedBy}
                                        </p>

                                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                                            <Clock3 size={13} />
                                            <span>Updated {formatRelativeTime(doc.updatedAt)}</span>
                                        </div>
                                    </div>

                                    <span className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${getRoleStyle(doc.role)}`}>
                                        {doc.role}
                                    </span>

                                    <ExternalLink
                                        size={17}
                                        className="shrink-0 text-slate-400"
                                    />
                                </Link>
                                <DropdownMenu>
                                    <DropdownMenuTrigger>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Options for ${doc.title}`}
                                            className="h-9 w-9 shrink-0 rounded-lg text-slate-500"
                                        >
                                            <MoreVertical size={19} />
                                        </Button>
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end" className="w-56">
                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSelectedDocument(doc);
                                                setShowRemoveConfirm(true);
                                            }}
                                            className="gap-3 cursor-pointer text-red-600 focus:text-red-600"
                                        >
                                            <FolderMinus size={16} />
                                            Remove from My Workspace
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        ))
                    ) : (
                        <EmptyState
                            variant="compact"
                            icon={documents.length === 0 ? Users : Search}
                            title={documents.length === 0 ? "No shared documents yet" : "No matching documents"}
                            message={documents.length === 0 ? "Documents shared with you will appear here." : "Try a different search term."}
                            actionLabel={documents.length > 0 ? "Clear search" : undefined}
                            onAction={documents.length > 0 ? () => setSearchQuery("") : undefined}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
        <AlertDialog open={showRemoveConfirm} onOpenChange={setShowRemoveConfirm}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Remove from My Workspace?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Are you sure you want to remove
                        "{selectedDocument?.title}" from your workspace?

                        You will lose access to this document unless
                        it is shared with you again. The original
                        document will not be deleted.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isRemoving}>
                        Cancel
                    </AlertDialogCancel>

                    <AlertDialogAction
                        onClick={(event) => {
                            event.preventDefault();
                            handleRemoveDocument();
                        }}
                        disabled={isRemoving}
                        className="bg-red-600 hover:bg-red-700"
                    >
                        {isRemoving ? "Removing..." : "Remove"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </main>
    );
}