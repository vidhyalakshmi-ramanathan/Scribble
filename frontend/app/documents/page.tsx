"use client";

import { Plus, Search, FileText, Clock3, Users, MoreVertical, Pencil, Trash2, FilePlus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "../lib/authContext";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAppShell } from "@/components/layouts/AppShellContent";
import { DocumentResponse } from "../lib/types";
import { formatRelativeTime } from "../lib/utils";
import AvatarGroup from "@/components/common/AvatarGroup";
import { createDocument, deleteDocument, getMyDocuments, updateDocumentMetadata } from "../lib/doc";
import ShareDocumentDialog from "@/components/dialogs/ShareDocumentDialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { getErrorMessage } from "../lib/error";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import EmptyState from "@/components/common/EmptyState";

export default function DocumentsPage() {
    const router = useRouter();
    const [isCreating, setIsCreating] = useState(false);
    const { searchQuery, setSearchQuery } = useAppShell();
    const { user, token } = useAuth();
    
    const [documents, setDocuments] = useState<DocumentResponse[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedDocument, setSelectedDocument] = useState<DocumentResponse | null>(null);
    const [isRenameOpen, setIsRenameOpen] = useState(false);
    const [isShareOpen, setIsShareOpen] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [renameTitle, setRenameTitle] = useState("");
    const [renameCategory, setRenameCategory] = useState("General");
    const [isRenaming, setIsRenaming] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const handleOpenRename = (doc: DocumentResponse) => {
        setSelectedDocument(doc);
        setRenameTitle(doc.title);
        setRenameCategory(doc.category);
        setIsRenameOpen(true);
    };

    const handleRenameDocument = async () => {
        if (!token || !selectedDocument || isRenaming) return;

        const trimmedTitle = renameTitle.trim();

        if (!trimmedTitle) {
            toast.error("Document title cannot be empty.");
            return;
        }

        try {
            setIsRenaming(true);

            await updateDocumentMetadata(selectedDocument.documentID, trimmedTitle, renameCategory, selectedDocument.collabVersion, token);
            const updatedDocuments = await getMyDocuments(token);
            setDocuments(updatedDocuments);
            setIsRenameOpen(false);
            toast.success("Document updated successfully!");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to update document."))
        } finally {
            setIsRenaming(false);
        }
    };

    const handleDeleteDocument = async () => {
        if (!token || !selectedDocument || isDeleting) return;

        try {
            setIsDeleting(true);

            await deleteDocument(selectedDocument.documentID, token);

            setDocuments((previous) =>
                previous.filter(
                    (doc) => doc.documentID !== selectedDocument.documentID
                )
            );
            setShowDeleteConfirm(false);
            setSelectedDocument(null);

            toast.success("Document deleted successfully!");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to delete document."));
        } finally {
            setIsDeleting(false);
        }
    };

    const fetchDocuments = useCallback(async () => {
        if (!token) return;

        try {
            setIsLoading(true);
            setError(null);

            const result = await getMyDocuments(token);
            setDocuments(result);
        } catch (err) {
            setError( err instanceof Error ? err.message : "Failed to load documents.");
        } finally {
            setIsLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchDocuments();
    }, [fetchDocuments]);

    const handleCreateDocument = async () => {
        if (!token || isCreating) return;

        try {
            setIsCreating(true);

            const document = await createDocument("Untitled document", {}, "General", token);

            if (!document.docID) {
                throw new Error("The server did not return a document ID.");
            }
            toast.success("Document created successfully!");
            router.push(`/documents/${document.docID}`);
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to create document."));
        } finally {
            setIsCreating(false);
        }
    };

    const filteredDocuments = documents.filter((doc) =>
        doc.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );

    if (isLoading) {
        return <LoadingState message="Loading your documents..." />;
    }

    if (error) {
        return (
            <ErrorState
                title="Unable to load documents"
                message={error}
                onRetry={fetchDocuments}
            />
        );
    }

    return (
    <main className="w-full flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        My Documents
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Create, organize, and manage your documents.
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={handleCreateDocument}
                    disabled={isCreating}
                    className="gap-2 rounded-lg bg-blue-600 hover:bg-blue-700"
                >
                    <Plus size={18} />
                    {isCreating ? "Creating..." : "New Document"}
                </Button>
            </div>

            <div className="relative mb-6">
                <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                <Input
                    type="search"
                    value={searchQuery}
                    placeholder="Search documents..."
                    aria-label="Search documents"
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="h-12 border-slate-200 bg-white pl-11"
                />
            </div>

            <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-slate-800">
                    All documents
                </h2>

                <Badge variant="secondary">
                    {filteredDocuments.length}{" "}
                    {filteredDocuments.length === 1 ? "document" : "documents"}
                </Badge>
            </div>

            <Card className="gap-0 overflow-hidden rounded-xl border-slate-200 py-0 shadow-sm">
                <CardContent className="max-h-[60vh] overflow-y-auto p-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {filteredDocuments.length > 0 ? (
                        filteredDocuments.map((doc) => (
                            <div
                                key={doc.documentID}
                                className="flex items-center gap-3 px-5 py-4 transition hover:bg-slate-50 sm:gap-4"
                            >
                                <Link href={`/documents/${doc.documentID}?from=documents`} key={doc.documentID} className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <FileText size={21} />
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-slate-800">
                                            {doc.title}
                                        </p>

                                        <p className="mt-1 truncate text-xs text-slate-500">
                                            {doc.category}
                                        </p>

                                        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                                            <Clock3 size={13} />
                                            <span>Updated {formatRelativeTime(doc.updatedAt)}</span>
                                        </div>
                                    </div>

                                    <div className="hidden items-center gap-2 sm:flex">
                                        <div className="hidden w-28 shrink-0 justify-end sm:flex">
                                            <AvatarGroup
                                                members={doc.members ?? []}
                                                ownerID={doc.ownerID}
                                                currentUserID={user?.userID ?? ""}
                                                max={2}
                                            />
                                        </div>
                                    </div>
                                </Link>
                                <DropdownMenu>
                                    <DropdownMenuTrigger>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={`Options for ${doc.title}`}
                                            onClick={(event) => event.stopPropagation()}
                                            className="h-9 w-9 shrink-0 rounded-lg text-slate-500 hover:bg-slate-200"
                                        >
                                            <MoreVertical size={19} />
                                        </Button>
                                    </DropdownMenuTrigger>

                                    <DropdownMenuContent align="end" className="w-48">
                                        <DropdownMenuItem
                                            onClick={() => handleOpenRename(doc)}
                                            className="gap-3 cursor-pointer"
                                        >
                                            <Pencil size={16} />
                                            Rename document
                                        </DropdownMenuItem>

                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSelectedDocument(doc);
                                                setIsShareOpen(true);
                                            }}
                                            className="gap-3 cursor-pointer"
                                        >
                                            <Users size={16} />
                                            Share document
                                        </DropdownMenuItem>

                                        <DropdownMenuSeparator />

                                        <DropdownMenuItem
                                            onClick={() => {
                                                setSelectedDocument(doc);
                                                setShowDeleteConfirm(true);
                                            }}
                                            className="gap-3 cursor-pointer text-red-600 focus:text-red-600"
                                        >
                                            <Trash2 size={16} />
                                            Delete document
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        ))
                    ) : (
                        <EmptyState
                            variant="compact"
                            icon={documents.length > 0 ? Search : FilePlus}
                            title={documents.length > 0 ? "No documents match your search" : "No documents yet"}
                            message={documents.length > 0 ? "Try another search term." : "Create your first document to get started."}
                            actionLabel={documents.length > 0 ? "Clear search" : "Create document"}
                            onAction={documents.length > 0 ? () => setSearchQuery("") : handleCreateDocument}
                        />
                    )}
                </CardContent>
            </Card>
        </div>
        {token && selectedDocument && (
            <ShareDocumentDialog
                documentID={selectedDocument.documentID}
                open={isShareOpen}
                onOpenChange={setIsShareOpen}
            />
        )}
        <Dialog open={isRenameOpen} onOpenChange={setIsRenameOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Rename document</DialogTitle>
                    <DialogDescription>
                        Update your document title and category.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Document title
                        </label>

                        <Input
                            value={renameTitle}
                            onChange={(event) =>
                                setRenameTitle(event.target.value)
                            }
                            placeholder="Enter document title"
                            maxLength={150}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Category
                        </label>

                        <Input
                            value={renameCategory}
                            onChange={(event) =>
                                setRenameCategory(event.target.value)
                            }
                            placeholder="Enter category"
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => setIsRenameOpen(false)}
                        disabled={isRenaming}
                    >
                        Cancel
                    </Button>

                    <Button
                        onClick={handleRenameDocument}
                        disabled={isRenaming || !renameTitle.trim()}
                        className="bg-blue-600 hover:bg-blue-700"
                    >
                        {isRenaming ? "Saving..." : "Save changes"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <AlertDialog
            open={showDeleteConfirm}
            onOpenChange={setShowDeleteConfirm}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Delete this document?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        Are you sure you want to delete
                        "{selectedDocument?.title}"?
                        This action cannot be undone. Document content
                        and version history may be permanently deleted.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isDeleting}>
                        Cancel
                    </AlertDialogCancel>

                    <AlertDialogAction
                        onClick={(event) => {
                            event.preventDefault();
                            handleDeleteDocument();
                        }}
                        disabled={isDeleting}
                        className="bg-red-600 hover:bg-red-700"
                    >
                        {isDeleting ? "Deleting..." : "Delete document"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </main>
    );
}
