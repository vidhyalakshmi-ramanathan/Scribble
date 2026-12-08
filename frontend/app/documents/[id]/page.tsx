"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ArrowLeft, Save, Share2, MoreHorizontal, History, Pencil, Trash2, Mail } from "lucide-react";
import { useAuth } from "@/app/lib/authContext";
import ShareDocumentDialog from "@/components/dialogs/ShareDocumentDialog";
import VersionHistoryDialog from "@/components/editor/VersionHistoryDialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { getDocument, checkpointDocument, updateDocumentMetadata, saveVersion, getDocumentMemberDetails, deleteDocument } from "@/app/lib/doc";
import { ApiError } from "@/app/lib/apiUtils";
import { CollaboratorPresence, DocumentContent } from "@/app/lib/types";
import OnlineCollaborators from "@/components/common/OnlineCollaborators";
import ManageInvitationsDialog from "@/components/dialogs/ManageInvitationsDialog";
import { getErrorMessage } from "@/app/lib/error";
import ErrorState from "@/components/common/ErrorState";
import LoadingState from "@/components/common/LoadingState";
import AccessDenied from "@/components/common/AccessDenied";

const RichTextEditor = dynamic(
    () => import("@/components/editor/RichTextEditor"),
    {
        ssr: false,
        loading: () => (
            <div className="min-h-[60vh] p-4 text-sm text-slate-400">
                Loading editor...
            </div>
        ),
    }
);

export default function DocumentEditorPage() {
    const params = useParams<{ id: string }>();
    const docID = params.id;
    const { token, user } = useAuth();
    const router = useRouter();

    const [title, setTitle] = useState("");
    const [content, setContent] = useState<DocumentContent>({ type: "doc", content: [{ type: "paragraph" }] });
    const [category, setCategory] = useState("General");
    const [collabVersion, setCollabVersion] = useState(0);
    const [restoreSequence, setRestoreSequence] = useState(0);  
    const [wordCount, setWordCount] = useState(0);
    const [onlineCollaborators, setOnlineCollaborators] = useState<CollaboratorPresence[]>([]);

    const [isLoading, setIsLoading] = useState(true);
    const [isDocumentLoaded, setIsDocumentLoaded] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [isRoleLoading, setIsRoleLoading] = useState(true);
    const [roleError, setRoleError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState(0);
    const [accessDenied, setAccessDenied] = useState(false);
    const [readOnly, setReadOnly] = useState(false);

    const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
    const [isSavingVersion, setIsSavingVersion] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [showSaveVersionConfirm, setShowSaveVersionConfirm] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isShareOpen, setIsShareOpen] = useState(false);
    const [isInvitationsOpen, setIsInvitationsOpen] = useState(false);

    const collabVersionRef = useRef(0);
    const contentRef = useRef<DocumentContent>(content);
    const persistedContentRef = useRef("");
    const persistQueueRef = useRef<Promise<void>>(Promise.resolve());
    const titleInputRef = useRef<HTMLInputElement>(null);
    const metadataQueueRef = useRef<Promise<void>>(Promise.resolve());
    const lastSavedRef = useRef({
        title: "",
        category: "",
    });

    const handleDeleteDocument = async () => {
        if (!token || !docID || isDeleting || readOnly) return;

        setIsDeleting(true);

        try {
            await deleteDocument(docID, token);
            setShowDeleteConfirm(false);
            toast.success("Document deleted successfully!");
            router.push("/documents");
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to delete document."));
        } finally {
            setIsDeleting(false);
        }
    };

    const handleSaveVersion = async () => {
        if (!token || !docID || isSavingVersion || readOnly || !isDocumentLoaded) return;

        setIsSavingVersion(true);

        try {
            await flushContent();
            if ( title !== lastSavedRef.current.title || category !== lastSavedRef.current.category ) {
                await updateDocumentMetadata(docID, title, category, token);

                lastSavedRef.current = {
                    title,
                    category,
                };
            }
            await saveVersion(docID, token);

            setSaveStatus("saved");
            setShowSaveVersionConfirm(false);
            toast.success("Version saved successfully!");
        } catch (err) {
            toast.error(`Save failed: ${getErrorMessage(err, "Please try again.")}`)
        } finally {
            setIsSavingVersion(false);
        }
    };

    const handleBack = () => {
        if (window.history.length > 1) {
            router.back();
        } else {
            router.push("/documents");
        }
    };

    // fetch member details
    useEffect(() => {
        let cancelled = false;

        async function loadRole() {
            if (!token || !docID || !user?.userID) {
                setReadOnly(true);
                setIsRoleLoading(false);
                setRoleError(null);
                setAccessDenied(false);
                return;
            }
                try {
                    setIsRoleLoading(true);
                    setReadOnly(true);
                    setRoleError(null);
                    setAccessDenied(false);

                    const member = await getDocumentMemberDetails(docID, user.userID, token);

                    if (cancelled) return;
                    
                    setReadOnly(member.role === "viewer");
            } catch (error) {
                if (cancelled) return;
                    
                setReadOnly(true);
                if (error instanceof ApiError && error.status === 403) {
                    setAccessDenied(true);
                } else {
                    setRoleError(getErrorMessage(error, "Failed to load document permissions."));
                }
            } finally {
                if (!cancelled) {
                    setIsRoleLoading(false);
                }
            }
        }
        loadRole();
        return () => {
            cancelled = true;
        };
    }, [docID, token, user?.userID, retryCount]);

    // load document
    useEffect(() => {
        if (!token || !docID) {
            setAccessDenied(false);
            setLoadError(null);
            setIsLoading(false);
            setIsDocumentLoaded(false);
            setReadOnly(true);
            return;
        }

        let cancelled = false;

        async function loadDocument() {
            setIsLoading(true);
            setIsDocumentLoaded(false);
            setLoadError(null);
            setReadOnly(true);
            setAccessDenied(false);

            const initialContent: DocumentContent = {
                type: "doc",
                content: [{ type: "paragraph" }],
            };

            setTitle("");
            setContent(initialContent);
            setCategory("General");
            setCollabVersion(0);
            setSaveStatus("saved");

            contentRef.current = initialContent;
            persistedContentRef.current = "";
            collabVersionRef.current = 0;
            lastSavedRef.current = {
                title: "",
                category: "",
            };

            try {
                const doc = await getDocument(docID, token!);

                if (cancelled) return;

                const loadedTitle = doc.title;
                const loadedContent: DocumentContent = doc.content ?? initialContent;
                setTitle(loadedTitle);
                setContent(loadedContent);
                setCategory(doc.category);
                setCollabVersion(doc.collabVersion);
                contentRef.current = loadedContent;
                persistedContentRef.current = JSON.stringify(loadedContent);
                collabVersionRef.current = doc.collabVersion;
                lastSavedRef.current = {
                    title: loadedTitle,
                    category: doc.category,
                };

                setSaveStatus("saved");
                setIsDocumentLoaded(true);
            } catch (err) {
                if (cancelled) return;
                
                setReadOnly(true);
                
                if (err instanceof ApiError && err.status === 403) {
                    setAccessDenied(true);
                } else {
                    setLoadError(err instanceof ApiError && err.status === 404
                        ? "Document not found."
                        : getErrorMessage(err, "Failed to load document.")
                    );
                }
            } finally {
                if (!cancelled) {
                    setIsLoading(false);
                }
            }
        }
        loadDocument();
        return () => {
            cancelled = true;
        };
    }, [docID, token, retryCount]);

    const saveMetadata = ( docID: string, title: string, category: string, token: string ) => {
        metadataQueueRef.current = metadataQueueRef.current
            .catch(() => undefined)
            .then(async () => {
                await updateDocumentMetadata(docID, title, category, token);
            });
        return metadataQueueRef.current;
    };

    const flushContent = async () => {
        if (!token || !docID || !isDocumentLoaded || readOnly) return;

        const saveLatest = async () => {
            // Persist again if another edit arrived while this snapshot was in flight.
            while (JSON.stringify(contentRef.current) !== persistedContentRef.current) {
                const snapshot = contentRef.current;
                const serialized = JSON.stringify(snapshot);
                let saved = false;
                for (let attempt = 0; attempt < 3; attempt += 1) {
                    try {
                        await checkpointDocument(docID, title, snapshot, category, collabVersionRef.current, token);
                        collabVersionRef.current += 1;
                        setCollabVersion(collabVersionRef.current);
                        persistedContentRef.current = serialized;
                        saved = true;
                        break;
                    } catch (error) {
                        if (!(error instanceof ApiError) || error.status !== 409 || attempt === 2) throw error;
                        const current = await getDocument(docID, token);
                        collabVersionRef.current = current.collabVersion;
                        setCollabVersion(current.collabVersion);
                    }
                }
                if (!saved) return;
            }
        };
        persistQueueRef.current = persistQueueRef.current.catch(() => undefined).then(saveLatest);
        await persistQueueRef.current;
    };

    useEffect(() => {
        if (!token || !docID || !isDocumentLoaded || readOnly) return;

        if (JSON.stringify(content) === persistedContentRef.current) return;

        const timeout = setTimeout(async () => {
            try {
                setSaveStatus("saving");
                await flushContent();
                setSaveStatus("saved");
            } catch (err) {
                setSaveStatus("error");
                toast.error(`Save failed: ${getErrorMessage(err, "Please try again.")}`);
            }
        }, 1000);

        return () => clearTimeout(timeout);
    }, [content, docID, token, isDocumentLoaded, readOnly, title, category]);

    useEffect(() => {
        if (!token || !docID || !isDocumentLoaded || readOnly) return;

        if ( title === lastSavedRef.current.title && category === lastSavedRef.current.category ) {
            return;
        }
        const timeout = setTimeout(async () => {
            try {
                setSaveStatus("saving");

                await saveMetadata(docID, title, category, token);
                lastSavedRef.current = { title, category };
                setSaveStatus("saved");
            } catch (err) {
                setSaveStatus("error");
                toast.error(`Save failed: ${getErrorMessage(err, "Please try again.")}`)
            }
        }, 1000);

        return () => clearTimeout(timeout);
    }, [title, category, docID, token, isDocumentLoaded, readOnly]);

    useEffect(() => {
        contentRef.current = content;
    }, [content]);

    useEffect(() => {
        setIsShareOpen(false);
    }, [docID]);

    if (!token) return null;

    if (isLoading || isRoleLoading) {
        return <LoadingState message="Loading your document..." />;
    }

    if (accessDenied) {
        return <AccessDenied onGoBack={handleBack} />;
    }

    if (roleError) {
        return (
            <ErrorState
                title="Unable to verify permissions"
                message={roleError}
                onRetry={() => setRetryCount((count) => count + 1)}
            />
        );
    }

    if (loadError) {
        return (
            <ErrorState
                title="Unable to load document"
                message={loadError}
                onRetry={() => setRetryCount((count) => count + 1)}
            />
        );
    }

    return (
        <>
            <main className="min-h-full bg-slate-50">
                <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Go back"
                                onClick={handleBack}
                                className="shrink-0 text-slate-500"
                            >
                                <ArrowLeft size={19} />
                            </Button>

                            <div className="min-w-0 flex-1 sm:flex-none">
                                <Input
                                    ref={titleInputRef}
                                    value={title}
                                    onChange={(event) => setTitle(event.target.value)}
                                    readOnly={readOnly}
                                    aria-label="Document title"
                                    className="h-9 max-w-64 rounded-lg border border-transparent px-3 text-sm font-semibold shadow-none hover:border-slate-200 focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-100"
                                />
                            </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            <span className={`hidden text-xs sm:inline ${
                                    saveStatus === "error"
                                        ? "text-red-600"
                                        : "text-slate-400"
                                }`}
                                role="status"
                                aria-live="polite"
                            >
                                {saveStatus === "saving"
                                    ? "Saving..."
                                    : saveStatus === "saved"
                                    ? "Saved"
                                    : "Save failed"}
                            </span>
                            <div
                                className="hidden items-center -space-x-2 sm:flex"
                                aria-label={`${onlineCollaborators.length} collaborators online`}
                            >
                                <OnlineCollaborators
                                    collaborators={onlineCollaborators}
                                    max={4}
                                />
                            </div>

                            {!readOnly && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowSaveVersionConfirm(true)}
                                    disabled={isSavingVersion || !isDocumentLoaded}
                                    className="gap-2"
                                >
                                    <Save size={16} />
                                    Save Version
                                </Button>
                            )}

                            <Button
                                type="button"
                                onClick={() => setIsShareOpen(true)}
                                disabled={!isDocumentLoaded || isRoleLoading}
                                className="gap-2 bg-blue-600 hover:bg-blue-700"
                            >
                                <Share2 size={16} />
                                <span className="hidden sm:inline">Share & manage access</span>
                            </Button>

                            <DropdownMenu>
                                <DropdownMenuTrigger>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-9 w-9 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                                    >
                                        <MoreHorizontal size={20} />
                                    </Button>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                    align="end"
                                    sideOffset={8}
                                    className="w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-200/50"
                                >
                                    <div className="px-2.5 py-2">
                                        <p className="text-xs font-semibold text-slate-900">
                                            Document options
                                        </p>
                                        <p className="text-[11px] text-slate-400">
                                            Manage your document
                                        </p>
                                    </div>

                                    <DropdownMenuSeparator className="my-1 bg-slate-100" />

                                    <DropdownMenuItem
                                        onClick={() => {
                                            requestAnimationFrame(() => {
                                                titleInputRef.current?.focus();
                                                titleInputRef.current?.select();
                                            });
                                        }}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm text-slate-700 focus:bg-slate-100"
                                    >
                                        <Pencil className="h-4 w-4 text-slate-400" />
                                        <span className="flex-1">Rename document</span>
                                        <span className="text-[10px] text-slate-400">Edit</span>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                        onClick={() => setIsHistoryOpen(true)}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm text-slate-700 focus:bg-slate-10"
                                    >
                                        <History className="h-4 w-4 text-slate-400" />
                                        <span className="flex-1">Version history</span>
                                    </DropdownMenuItem>

                                    <DropdownMenuItem
                                        onClick={() => setIsInvitationsOpen(true)}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm text-slate-700 focus:bg-slate-100"
                                    >
                                        <Mail className="h-4 w-4 text-slate-400" />
                                        <span className="flex-1">Manage invitations</span>
                                    </DropdownMenuItem>

                                    <DropdownMenuSeparator className="my-1 bg-slate-100" />
                                    
                                    <DropdownMenuItem
                                        onClick={(event) => {
                                            event.preventDefault();
                                            setShowDeleteConfirm(true);
                                        }}
                                        disabled={readOnly}
                                        className="flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm text-red-600 focus:bg-red-50 focus:text-red-700"
                                    >
                                        <Trash2 className="h-5 w-5" />
                                        <span className="flex-1">Delete document</span>
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                </header>

                {/* Writing area */}
                <div className="mx-auto max-w-5xl px-3 py-6 sm:px-8 sm:py-10">
                    <div className="mx-auto min-h-[70vh] max-w-3xl rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-12 sm:py-12">
                        <RichTextEditor
                            key={docID}
                            docID={docID}
                            token={token}
                            userID={user?.userID ?? "anonymous"}
                            username={user?.username ?? "Collaborator"}
                            readOnly={readOnly}
                            initialContent={content}
                            resetSequence={restoreSequence}
                            onWordCountChange={setWordCount}
                            onContentChange={(nextContent) => {
                                if (readOnly) return;
                                contentRef.current = nextContent;
                                setContent(nextContent);
                            }}
                            onReadOnlyChange={setReadOnly}
                            onPresenceChange={setOnlineCollaborators}
                        />
                    </div>
                    <div className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
                        <span>{wordCount} words</span>
                    </div>
                </div>

                {token && (
                    <>
                    <ShareDocumentDialog
                        documentID={docID}
                        open={isShareOpen}
                        onOpenChange={setIsShareOpen}
                    />
                    <VersionHistoryDialog
                        docID={docID}
                        token={token}
                        collabVersion={collabVersion}
                        open={isHistoryOpen}
                        readOnly={readOnly}
                        onOpenChange={setIsHistoryOpen}
                        onRestored={(doc) => {
                            const restoredContent: DocumentContent = doc.content ?? { type: "doc", content: [{ type: "paragraph" }] };
                            setTitle(doc.title);
                            setContent(restoredContent);
                            contentRef.current = restoredContent;
                            persistedContentRef.current = JSON.stringify(restoredContent);
                            setCategory(doc.category);
                            setCollabVersion(doc.collabVersion);
                            collabVersionRef.current = doc.collabVersion;
                            lastSavedRef.current = {
                                title: doc.title,
                                category: doc.category,
                            };
                            setSaveStatus("saved");
                            setRestoreSequence((sequence) => sequence + 1);
                        }}
                    />
                    <ManageInvitationsDialog
                        documentID={docID}
                        open={isInvitationsOpen}
                        onOpenChange={setIsInvitationsOpen}
                    />
                    </>
                )}
            </main>
            <AlertDialog open={showSaveVersionConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle> Save version? </AlertDialogTitle>
                        <AlertDialogDescription> This will save the document version. A new version snapshot may be created by the server. </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSavingVersion}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            onClick={(event) => {
                                event.preventDefault();
                                handleSaveVersion();
                            }}
                            disabled={isSavingVersion}
                        >
                            {isSavingVersion ? "Saving..." : "Yes, save"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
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
                            Are you sure you want to delete "{title}"?
                            This action cannot be undone. All document
                            content and version history may be permanently
                            deleted.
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
        </>
    );
}
