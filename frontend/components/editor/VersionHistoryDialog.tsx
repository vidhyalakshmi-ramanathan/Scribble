"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { History, RotateCcw, Clock, FileText, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getVersions, restoreVersion, getDocument, getVersion } from "@/app/lib/doc";
import { DocumentVersionDetailRes, DocumentVersionsList } from "@/app/lib/types";
import { VersionHistoryDialogProps } from "@/app/lib/props";
import VersionContentPreview from "./VersionContentPreview";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { getErrorMessage } from "@/app/lib/error";
import EmptyState from "../common/EmptyState";
import ErrorState from "../common/ErrorState";
import LoadingState from "../common/LoadingState";

export default function VersionHistoryDialog({
    docID,
    token,
    collabVersion,
    open,
    readOnly,
    onOpenChange,
    onRestored,
}: VersionHistoryDialogProps) {
    const [versions, setVersions] = useState<DocumentVersionsList[]>([]);
    const [selectedVersion, setSelectedVersion] = useState<number | null>(null);
    const [selectedVersionDetail, setSelectedVersionDetail] = useState<DocumentVersionDetailRes | null>(null);
    const [isPreviewLoading, setIsPreviewLoading] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [restoringVersion, setRestoringVersion] = useState<number | null>(null);
    const [versionsError, setVersionsError] = useState<string | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);
    const versionsRequestID = useRef(0);
    const [showRestoreConfirm, setShowRestoreConfirm] = useState(false);
    const previewRequestID = useRef(0);

    const fetchVersionDetail = useCallback(async (version: number) => {
        const requestID = ++previewRequestID.current;

        setIsPreviewLoading(true);
        setSelectedVersionDetail(null);
        setPreviewError(null);

        try {
            if (!token) {
                throw new Error("Authentication required. Please log in again.");
            }
            const data = await getVersion(docID, version, token);

            if (requestID === previewRequestID.current) {
                setSelectedVersionDetail(data);
            }
        } catch (error) {
            if (requestID === previewRequestID.current) {
                setPreviewError(getErrorMessage(error, "Failed to load version preview."));
            }
        } finally {
            if (requestID === previewRequestID.current) {
                setIsPreviewLoading(false);
            }
        }
    }, [docID, token]);

    const fetchVersions = useCallback(async () => {
        previewRequestID.current++;
        const requestID = ++versionsRequestID.current;

        if (!token) {
            setVersions([]);
            setVersionsError("Authentication required. Please log in again.");
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        setVersionsError(null);
        setVersions([]);
        setSelectedVersion(null);
        setSelectedVersionDetail(null);
        setPreviewError(null);

        try {
            const data = await getVersions(docID, token);

            if (requestID !== versionsRequestID.current) return;

            const sortedVersions = [...(data ?? [])].sort(
                (a, b) => b.version - a.version
            );

            setVersions(sortedVersions);

            if (sortedVersions.length > 0) {
                const latestVersion = sortedVersions[0].version;

                setSelectedVersion(latestVersion);
                await fetchVersionDetail(latestVersion);
            }
        } catch (error) {
            if (requestID === versionsRequestID.current) {
                setVersionsError(getErrorMessage(error, "Failed to load version history."));
            }
        } finally {
            if (requestID === versionsRequestID.current) {
                setIsLoading(false);
            }
        }
    }, [docID, token, fetchVersionDetail]);

    const selectedVersionItem = versions.find(
        (version) => version.version === selectedVersion
    );

    const handleRestore = async () => {
        if (!token || readOnly || selectedVersion === null || restoringVersion !== null) return;

        const version = selectedVersion;
        setRestoringVersion(version);

        try {
            await restoreVersion( docID, version, collabVersion, token);

            const restoredDocument = await getDocument(docID, token);

            onRestored(restoredDocument);
            toast.success(`Restored version ${version}.`);
            onOpenChange(false);
        } catch (err) {
            toast.error(getErrorMessage(err, "Failed to restore version."));
        } finally {
            setRestoringVersion(null);
        }
    };

    useEffect(() => {
        if (!open) return;

        fetchVersions();

        return () => {
            versionsRequestID.current++;
            previewRequestID.current++;
        };
    }, [open, fetchVersions]);

    return (
        <>
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="flex h-[85vh] max-h-[850px] w-[95vw] max-w-6xl flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 sm:max-w-6xl"
            >
                <DialogHeader className="flex shrink-0 flex-row items-center justify-between border-b border-slate-200 px-5 py-4 text-left dark:border-slate-800 sm:px-7">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800">
                            <History className="h-5 w-5" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-lg font-semibold">
                                Version history
                            </DialogTitle>
                            <DialogDescription className="text-xs sm:text-sm">
                                Browse previous snapshots and restore your work.
                            </DialogDescription>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Close version history"
                        onClick={() => onOpenChange(false)}
                    >
                        <X className="h-5 w-5" />
                    </Button>
                </DialogHeader>

                {/* Main two-panel layout */}
                <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[280px_minmax(0,1fr)]">
                    {/* Left: Version timeline */}
                    <aside className="flex min-h-0 flex-col border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 md:border-b-0 md:border-r">
                        <div className="shrink-0 px-5 pb-3 pt-5">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Saved versions
                            </p>
                            <p className="mt-1 text-sm text-slate-500">
                                {versions.length}{" "}
                                {versions.length === 1 ? "snapshot" : "snapshots"}
                            </p>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
                            {isLoading ? (
                                <LoadingState message="Loading versions..." />
                            ) : versionsError ? (
                                <ErrorState
                                    title="Unable to load version history"
                                    message={versionsError}
                                    onRetry={fetchVersions}
                                />
                            ) : versions.length === 0 ? (
                                <EmptyState
                                    title="No saved versions yet"
                                    message="Click Save Version in your editor to create your first snapshot."
                                    icon={History}
                                    variant="compact"
                                />
                            ) : (
                                <div className="relative space-y-1">
                                    <div className="absolute bottom-5 left-[23px] top-5 w-px bg-slate-200 dark:bg-slate-700" />
                                    {versions.map((version, index) => {
                                        const isSelected = version.version === selectedVersion;
                                        return (
                                            <button
                                                key={version.version}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedVersion(version.version);
                                                    fetchVersionDetail(version.version);
                                                }}
                                                className={`relative flex w-full gap-3 rounded-xl p-3 text-left transition-colors ${
                                                    isSelected
                                                        ? "bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
                                                        : "hover:bg-white/70 dark:hover:bg-slate-800/50"
                                                }`}
                                            >
                                                <div className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-900">
                                                    <div
                                                        className={`h-2 w-2 rounded-full ${
                                                            isSelected
                                                                ? "bg-slate-900 dark:bg-white"
                                                                : "bg-slate-300 dark:bg-slate-600"
                                                        }`}
                                                    />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold">
                                                            Version{" "}
                                                            {version.version}
                                                        </span>
                                                        {index === 0 && (
                                                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                                                                Latest
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="mt-1 truncate text-xs text-slate-500">
                                                        {version.modifiedByUserName}
                                                    </p>
                                                    <p className="mt-1.5 text-xs leading-5 text-slate-400">
                                                        {new Date(
                                                            version.createdAt
                                                        ).toLocaleString()}
                                                    </p>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </aside>
                    {/* Right: Selected version preview */}
                    <section className="flex min-h-0 min-w-0 flex-col">
                        {selectedVersionItem ? (
                            <>
                                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-7">
                                    <div className="min-w-0">
                                        {selectedVersionItem ? (
                                            <>
                                                <p className="text-xs font-medium text-slate-500">
                                                    PREVIEWING VERSION {selectedVersionItem.version}
                                                </p>

                                                <h3 className="mt-1 truncate text-lg font-semibold">
                                                    {selectedVersionItem.title || "Untitled document"}
                                                </h3>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    <Clock className="mr-1 inline h-3.5 w-3.5" />
                                                    {new Date(selectedVersionItem.createdAt).toLocaleString()}
                                                </p>
                                            </>
                                        ) : null}
                                    </div>
                                    {!readOnly && (
                                        <Button
                                            type="button"
                                            onClick={() => setShowRestoreConfirm(true)}
                                            disabled={restoringVersion !== null || isPreviewLoading}
                                            className="shrink-0"
                                        >
                                            <RotateCcw className="mr-2 h-5 w-5" />
                                            Restore this version
                                        </Button>
                                    )}
                                </div>

                                <div className="min-h-0 flex-1 overflow-y-auto bg-white px-5 py-6 dark:bg-slate-950 sm:px-8 sm:py-8">
                                    <article className="mx-auto max-w-3xl">
                                        <div className="mb-6 flex items-center gap-2 text-xs text-slate-400">
                                            <FileText className="h-5 w-5" />
                                            Read-only preview
                                        </div>
                                        {isPreviewLoading ? (
                                             <LoadingState message="Loading preview..." />
                                        ) : previewError ? (
                                            <ErrorState
                                                title="Unable to load preview"
                                                message={previewError}
                                                onRetry={() => {
                                                    if (selectedVersion !== null) {
                                                        fetchVersionDetail(selectedVersion);
                                                    }
                                                }}
                                            />
                                        ) : selectedVersionDetail?.content ? (
                                            <VersionContentPreview
                                                content={selectedVersionDetail.content}
                                            />
                                        ) : (
                                            <EmptyState
                                                title="No content available"
                                                message="This version doesn't contain any document content."
                                                icon={FileText}
                                                variant="compact"
                                            />
                                        )}
                                    </article>
                                </div>
                            </>
                        ) : (
                            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
                                    <FileText className="h-7 w-7 text-slate-400" />
                                </div>

                                <h3 className="font-medium">
                                    {isLoading
                                        ? "Loading version history..."
                                        : "Select a version"}
                                </h3>
                                <p className="mt-2 max-w-xs text-sm text-slate-500">
                                    Choose a snapshot from the timeline to preview its document content.
                                </p>
                            </div>
                        )}
                    </section>
                </div>
            </DialogContent>
        </Dialog>
        <AlertDialog
            open={showRestoreConfirm}
            onOpenChange={setShowRestoreConfirm}
        >
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        Restore version {selectedVersion}?
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        This will restore the document to the selected historical
                        version. Your current document content will be replaced.
                        A new version snapshot may be created by the server.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={restoringVersion !== null}>
                        Cancel
                    </AlertDialogCancel>

                    <AlertDialogAction
                        onClick={(event) => {
                            event.preventDefault();
                            setShowRestoreConfirm(false);
                            handleRestore();
                        }}
                        disabled={restoringVersion !== null}
                    >
                        {restoringVersion !== null ? "Restoring..." : "Yes, restore"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    );
}