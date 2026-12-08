"use client";

import Link from "next/link";
import { Plus, FileText, Users, Clock3, ArrowRight, Mail, Sparkles, Check, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import StatCard from "./StatCard";
import RecentDocuments from "./RecentDocuments";
import { useAuth } from "@/app/lib/authContext";
import { useState } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { DashboardContentProps } from "@/app/lib/props";
import AllInvitationsDialog from "../dialogs/AllInvitationsDialog";
import { PendingInvite } from "@/app/lib/types";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { acceptInvite, createDocument, declineInvite } from "@/app/lib/doc";
import { ApiError } from "@/app/lib/apiUtils";
import { getRoleStyle } from "@/app/lib/utils";
import EmptyState from "@/components/common/EmptyState";
import { getErrorMessage } from "@/app/lib/error";

export default function DashboardContent({
    documents,
    searchQuery,
    recentDocuments,
    sharedDocuments,
    pendingInvites,
    refreshDashboard
}: DashboardContentProps) {
    const { user, token } = useAuth();
    const router = useRouter();

    const [isCreating, setIsCreating] = useState(false);
    const [showAllInvites, setShowAllInvites] = useState(false);
    const [selectedInvite, setSelectedInvite] = useState<PendingInvite | null>(null);
    const [selectedAction, setSelectedAction] = useState<"accept" | "decline" | null>(null);
    const [processingInviteID, setProcessingInviteID] = useState<string | null>(null);

    const handleCreateDocument = async () => {
        if (!token || isCreating) return;

        try {
            setIsCreating(true);

            const doc = await createDocument("Untitled document", {}, "General", token);

            if (!doc.docID) {
                throw new Error("The server did not return a document ID.");
            }
            toast.success("Document created successfully!");
            router.push(`/documents/${doc.docID}`);
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to create document."));
        } finally {
            setIsCreating(false);
        }
    };

    function requestInviteAction( invite: PendingInvite, action: "accept" | "decline" ) {
        setSelectedInvite(invite);
        setSelectedAction(action);
    }

    async function handleAction( invite: PendingInvite, action: "accept" | "decline" ) {
        if (!token || processingInviteID) return;

        setProcessingInviteID(invite.invitationID);

        try {
            if (action === "accept") {
                await acceptInvite( invite.documentID, invite.invitationID, token );
            } else {
                await declineInvite( invite.documentID, invite.invitationID, token );
            }

            setSelectedInvite(null);
            setSelectedAction(null);

            toast.success(
                action === "accept"
                    ? "Invitation accepted successfully!"
                    : "Invitation declined successfully!"
            );

            const refreshed = await refreshDashboard();

            if (!refreshed) {
                toast.error("Dashboard refresh failed. Please reload.");
            }

        } catch (error) {
            if (error instanceof ApiError) {
                if (error.status === 409 || error.status === 404) {
                    setSelectedInvite(null);
                    setSelectedAction(null);

                    toast.error(error.message);

                    const refreshed = await refreshDashboard();

                    if (!refreshed) {
                        toast.error("Could not refresh invitations. Please reload.");
                    }
                } else {
                    toast.error(error.message);
                }
            } else {
                toast.error(error instanceof Error ? error.message : `Failed to ${action} invitation.`);
            }
        } finally {
            setProcessingInviteID(null);
        }
    }

    return (
        <>
        <main
            id="dashboard"
            className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8"
        >
            {/* Welcome section */}
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="mb-2 text-sm font-medium text-blue-600">
                        YOUR WORKSPACE
                    </p>

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                        Welcome back, {user?.username ?? "there"}!
                    </h1>

                    <p className="mt-2 text-sm text-slate-500 sm:text-base">
                        Your ideas, documents, and team — all in one place. Here's what's happening with your documents. Here's what's happening with your documents.
                    </p>
                </div>

                <Button
                    type="button"
                    onClick={handleCreateDocument}
                    disabled={isCreating}
                    className="gap-2 rounded-xl bg-blue-600 px-5 py-3 shadow-lg shadow-blue-600/20 hover:bg-blue-700"
                >
                    <Plus size={18} />
                    {isCreating ? "Creating..." : "Create document"}
                </Button>
            </section>

            {/* Statistics */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                <StatCard
                    title="My documents"
                    value={documents.length}
                    description="Your personal documents"
                    icon={FileText}
                    iconColor="text-blue-600"
                    iconBackground="bg-blue-50"
                />

                <StatCard
                    title="Shared with me"
                    value={sharedDocuments.length}
                    description="Documents shared with you"
                    icon={Users}
                    iconColor="text-purple-600"
                    iconBackground="bg-purple-50"
                />

                <StatCard
                    title="Recently updated"
                    value={recentDocuments.length}
                    description="Updated in the last 7 days"
                    icon={Clock3}
                    iconColor="text-emerald-600"
                    iconBackground="bg-emerald-50"
                />
            </section>

            {/* Main dashboard columns */}
            <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3">
                <div className="space-y-6 xl:col-span-2">
                    <div id="my-documents" className="scroll-mt-24">
                        <RecentDocuments
                            documents={recentDocuments}
                            searchQuery={searchQuery}
                            onCreateDocument={handleCreateDocument}
                        />
                    </div>

                    <Card id="shared" className="gap-0 rounded-2xl border-slate-200 py-0 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between gap-3 px-5 pt-5">
                           <div>
                                <CardTitle className="text-base font-bold text-slate-900">
                                    Shared with me
                                </CardTitle>

                                <p className="mt-1 text-sm text-slate-500">
                                    Documents your teammates shared with you
                                </p>
                            </div>

                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                <Users size={20} />
                            </div>
                        </CardHeader>

                        <CardContent className="p-5">
                            {sharedDocuments.length > 0 ? (
                                <div className="space-y-3">
                                    {sharedDocuments.slice(0, 3).map((doc) => (
                                        <Link href={`/documents/${doc.documentID}?from=dashboard`} key={doc.documentID} className="flex items-center gap-3 rounded-xl bg-slate-50 p-4">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
                                                <FileText size={19} />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-semibold text-slate-800">
                                                    {doc.title}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-500">
                                                    Shared by {doc.sharedBy}
                                                </p>
                                            </div>

                                            <span className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${getRoleStyle(doc.role)}`}>
                                                {doc.role}
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <EmptyState
                                    variant="compact"
                                    icon={Users}
                                    title="No shared documents yet"
                                    message="Documents shared with you will appear here."
                                />
                            )}
                            <div className="mt-4 flex justify-center">
                                <Link
                                    href="/shared"
                                    className="flex items-center gap-2 text-sm font-semibold text-blue-600"
                                >
                                    Browse shared documents
                                    <ArrowRight size={16} />
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="space-y-6">
                    {/* Invitations */}
                    <Card className="gap-0 rounded-2xl border-slate-200 py-0 shadow-sm">
                        <CardHeader className="flex flex-row items-center gap-3 px-5 pt-5">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600">
                                <Mail size={20} />
                            </div>

                            <div>
                                <CardTitle className="text-base font-bold text-slate-900">
                                    Invitations
                                </CardTitle>

                                <p className="mt-1 text-sm text-slate-500">
                                    Pending document invites
                                </p>
                            </div>
                        </CardHeader>

                        <CardContent className="p-5">
                            {pendingInvites.length > 0 ? (
                                <div className="space-y-3">
                                    {pendingInvites.slice(0, 3).map((invite) => (
                                        <div
                                            key={invite.invitationID}
                                            className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300"
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate text-sm font-semibold text-slate-800">
                                                        {invite.title}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-500">
                                                        Invited by {invite.inviterName}
                                                    </p>
                                                </div>

                                                <Badge variant="secondary">
                                                    {invite.role}
                                                </Badge>
                                            </div>

                                            <div className="mt-3 flex items-center justify-between">
                                                <span className="text-xs text-slate-400">
                                                    Expires {new Date(invite.expiresAt).toLocaleDateString()}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="outline"
                                                        title="Accept invitation"
                                                        aria-label="Accept invitation"
                                                        className="h-9 w-9 rounded-lg border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                                                        onClick={() => requestInviteAction(invite, "accept")}
                                                    >
                                                        <Check size={17} />
                                                    </Button>

                                                    <Button
                                                        type="button"
                                                        size="icon"
                                                        variant="outline"
                                                        title="Decline invitation"
                                                        aria-label="Decline invitation"
                                                        className="h-9 w-9 rounded-lg border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600"
                                                        onClick={() => requestInviteAction(invite, "decline")}
                                                    >
                                                        <X size={17} />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                    {pendingInvites.length > 3 && (
                                        <button
                                            type="button"
                                            onClick={() => setShowAllInvites(true)}
                                            className="mt-2 flex w-full items-center justify-center gap-2 py-2 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-700"
                                        >
                                            View all {pendingInvites.length} invitations
                                            <ArrowRight size={16} />
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <EmptyState
                                    variant="compact"
                                    icon={Mail}
                                    title="You're all caught up!"
                                    message="New invitations will appear here."
                                />
                            )}
                        </CardContent>
                    </Card>

                    {/* Collaboration promo */}
                    <Card className="gap-0 overflow-hidden rounded-2xl border-0 bg-gradient-to-br from-blue-600 to-indigo-700 py-0 text-white shadow-sm">
                        <CardContent className="p-5">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                                <Sparkles size={21} />
                            </div>

                            <h2 className="mt-4 text-lg font-bold">Better together - Ready to collaborate?</h2>

                            <p className="mt-2 text-sm leading-6 text-blue-100">
                                Open a document, invite your teammates, and work on documents together in real time.
                            </p>

                            <Button
                                type="button"
                                onClick={() => router.push("/documents")}
                                variant="secondary"
                                className="mt-5 gap-2 rounded-xl bg-white text-blue-700 hover:bg-blue-50"
                            >
                                Get started
                                <ArrowRight size={16} />
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </section>

        </main>
        <AllInvitationsDialog
            open={showAllInvites}
            onOpenChange={setShowAllInvites}
            invitations={pendingInvites}
            onRequestAction={requestInviteAction}
            processingInviteID={processingInviteID}
        />
        <AlertDialog
            open={!!selectedInvite && !!selectedAction}
            onOpenChange={(open) => {
                if (!open) {
                    setSelectedInvite(null);
                    setSelectedAction(null);
                }
            }}
        >
            <AlertDialogContent className="w-[calc(100%-2rem)] rounded-2xl sm:max-w-[420px]">
                <AlertDialogHeader>
                    <AlertDialogTitle>
                        {selectedAction === "accept"
                            ? "Accept invitation?"
                            : "Decline invitation?"}
                    </AlertDialogTitle>

                    <AlertDialogDescription>
                        {selectedAction === "accept" ? (
                            <>
                                You'll get access to{" "}
                                <span className="font-medium text-foreground">
                                    {selectedInvite?.title}
                                </span>{" "}
                                as a {selectedInvite?.role}.
                            </>
                        ) : (
                            <>
                                Are you sure you want to decline the invitation to{" "}
                                <span className="font-medium text-foreground">
                                    {selectedInvite?.title}
                                </span>?
                            </>
                        )}
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel className="rounded-lg">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={async (event) => {
                            event.preventDefault();

                            if (!selectedInvite || !selectedAction || processingInviteID) return;

                            await handleAction(selectedInvite, selectedAction);
                        }}
                        disabled={!!processingInviteID}
                        className={ selectedAction === "accept" ? "rounded-lg bg-emerald-600 hover:bg-emerald-700" : "rounded-lg bg-red-600 hover:bg-red-700"}
                    >
                        {processingInviteID ? (
                            <>
                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                Processing...
                            </>
                        ) : selectedAction === "accept" ? (
                            "Accept invitation"
                        ) : (
                            "Decline invitation"
                        )}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    );
}