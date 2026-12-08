"use client";

import { useCallback, useEffect, useState } from "react";
import { Mail, Clock, X, CheckCircle2, RefreshCw, Users, Hourglass, LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ManageInvitationsDialogProps } from "@/app/lib/props";
import { DocumentInvites, Invites, MembershipStatus } from "@/app/lib/types";
import { getDocumentInvitations, inviteMember } from "@/app/lib/doc";
import { useAuth } from "@/app/lib/authContext";
import { formatExpiryDate, formatRelativeTime, getRoleStyle, statusStyles } from "@/app/lib/utils";
import { toast } from "sonner";
import { getErrorMessage } from "@/app/lib/error";
import ErrorState from "../common/ErrorState";
import LoadingState from "../common/LoadingState";
import EmptyState from "../common/EmptyState";

export default function ManageInvitationsDialog({
    documentID,
    open,
    onOpenChange,
}: ManageInvitationsDialogProps) {
    const { token } = useAuth();
    const [invitations, setInvitations] = useState<DocumentInvites[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [invitingID, setInvitingID] = useState<string | null>(null);

    const fetchInvitations = useCallback(async () => {
        if (!token) return;

        try {
            setIsLoading(true);
            setError(null);

            const result = await getDocumentInvitations(documentID, token);
            setInvitations(result);
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load invitations."));
        } finally {
            setIsLoading(false);
        }
    }, [documentID, token]);

    const handleInviteAgain = async (invite: DocumentInvites) => {
        if (!token) return;

        try {
            setInvitingID(invite.id);
            await inviteMember(documentID, invite.invitedEmail, invite.role, token);

            toast.success("Invitation sent successfully!");

            await fetchInvitations();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to send invitation."));
        } finally {
            setInvitingID(null);
        }
    };

    useEffect(() => {
        if (open) {
            fetchInvitations();
        }
    }, [open, fetchInvitations]);

    const pendingCount = invitations.filter(
        (invite) => invite.status === Invites.PENDING
    ).length;

    const acceptedCount = invitations.filter(
        (invite) => invite.status === Invites.ACCEPTED
    ).length;

    const rejectedCount = invitations.filter(
        (invite) => invite.status === Invites.REJECTED
    ).length;

    const expiredCount = invitations.filter(
        (invite) => invite.status === Invites.EXPIRED
    ).length;

    const latestInviteByEmail = new Map<string, string>();

    invitations.forEach((invite) => {
        const email = invite.invitedEmail.trim().toLowerCase();

        if (!latestInviteByEmail.has(email)) {
            latestInviteByEmail.set(email, invite.id);
        }
    });

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                showCloseButton={false}
                className="flex max-h-[85dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border bg-background p-0 shadow-2xl sm:max-w-[600px]"
            >
                <DialogHeader className="shrink-0 space-y-0 px-5 pb-5 pt-5 sm:px-6 sm:pt-6">
                    <div className="flex items-start justify-between gap-5">
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                <Mail className="h-5 w-5" />
                            </div>

                            <div className="min-w-0">
                                <DialogTitle className="text-base font-semibold tracking-tight sm:text-lg">
                                    Manage invitations
                                </DialogTitle>
                                <DialogDescription className="mt-1 text-xs leading-relaxed">
                                    Track invitation activity and manage document access.
                                </DialogDescription>
                            </div>
                        </div>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => onOpenChange(false)}
                            className="h-8 w-8 shrink-0 rounded-full text-muted-foreground hover:bg-muted"
                        >
                            <X className="h-5 w-5" />
                            <span className="sr-only">Close dialog</span>
                        </Button>
                    </div>
                </DialogHeader>

                <div className="border-t" />

                <div className="shrink-0 px-5 py-5 sm:px-6">
                    <div className="rounded-xl border bg-muted/10 p-3">
                        <div className="flex items-center gap-3">
                            <div className="min-w-[65px]">
                                <p className="text-[11px] font-medium text-muted-foreground">
                                    Total
                                </p>
                                <p className="mt-1 text-2xl font-bold tabular-nums">
                                    {invitations.length}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                    Invitations
                                </p>
                            </div>
                            <div className="h-12 w-px shrink-0 bg-border" />
                            <div className="min-w-0 flex-1">
                                <div className="grid grid-cols-4 gap-1">
                                    {[{
                                        label: "Pending",
                                        count: pendingCount,
                                        color: "text-amber-600 dark:text-amber-400",
                                        bar: "bg-amber-500",
                                    },
                                    {
                                        label: "Accepted",
                                        count: acceptedCount,
                                        color: "text-blue-600 dark:text-blue-400",
                                        bar: "bg-blue-500",
                                    },
                                    {
                                        label: "Rejected",
                                        count: rejectedCount,
                                        color: "text-red-600 dark:text-red-400",
                                        bar: "bg-red-500",
                                    },
                                    {
                                        label: "Expired",
                                        count: expiredCount,
                                        color: "text-slate-500 dark:text-slate-400",
                                        bar: "bg-slate-500",
                                    }].map((stat) => (
                                        <div key={stat.label} className="min-w-0 px-1">
                                            <p className="truncate text-[10px] font-medium text-muted-foreground">
                                                {stat.label}
                                            </p>
                                            <p className={`mt-1 text-lg font-semibold tabular-nums ${stat.color}`}>
                                                {stat.count}
                                            </p>
                                            <div className={`mt-2 h-1 rounded-full ${stat.bar}`} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="border-t" />

                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    {isLoading && invitations.length === 0 ? (
                        <LoadingState message="Loading invitations..." />
                    ) : error ? (
                        <ErrorState
                            title="Unable to load invitations"
                            message={error}
                            onRetry={fetchInvitations}
                        />
                    ) : invitations.length > 0 ? (
                        <div className="space-y-3">
                            {invitations.map((invite) => (
                                <div
                                    key={invite.id}
                                    className="group rounded-xl border bg-card p-3.5 transition-colors hover:bg-muted/30 sm:p-5"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex min-w-0 flex-1 items-start gap-3">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                                                <Mail className="h-5 w-5" />
                                            </div>
                                            
                                            <div className="min-w-0 flex-1">
                                                <p className="break-all text-sm font-semibold">
                                                    {invite.invitedEmail}
                                                </p>

                                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                                    <Badge
                                                        variant="outline"
                                                        className={`rounded-md px-2 py-0.5 text-[10px] capitalize ${getRoleStyle(invite.role)}`}
                                                    >
                                                        {invite.role}
                                                    </Badge>

                                                    <span className="text-[11px] text-muted-foreground">
                                                        Invited by <span className="font-medium text-foreground"> {invite.inviterName || "Unknown user"} </span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <Badge
                                            variant="outline"
                                            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-medium capitalize ${statusStyles[invite.status]}`}
                                        >
                                            {invite.status === Invites.PENDING && (
                                                <Hourglass className="mr-1 h-3 w-3" />
                                            )}

                                            {invite.status === Invites.ACCEPTED && (
                                                <CheckCircle2 className="mr-1 h-3 w-3" />
                                            )}
                                            {invite.status}
                                        </Badge>
                                    </div>

                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                            <Clock className="h-3.5 w-3.5 shrink-0" />

                                            {invite.status === Invites.ACCEPTED
                                                ? `Accepted · Sent ${formatRelativeTime(invite.createdAt)}`
                                                : invite.status === Invites.PENDING
                                                    ? `${formatExpiryDate(invite.expiresAt)}`
                                                    : `${invite.status} · Sent ${formatRelativeTime(invite.createdAt)}`
                                            }
                                        </div>
                                        {invite.membershipStatus === MembershipStatus.ACTIVE && (
                                            <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-500">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Active member
                                            </span>
                                        )}
                                        {invite.membershipStatus === MembershipStatus.LEFT && (
                                            <span className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                                                <LogOut className="h-3.5 w-3.5" />
                                                Left workspace
                                            </span>
                                        )}
                                        {invite.membershipStatus === MembershipStatus.PENDING && (
                                            <span className="flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-500">
                                                <Hourglass className="h-3.5 w-3.5" />
                                                Awaiting response
                                            </span>
                                        )}
                                        {(invite.membershipStatus === MembershipStatus.LEFT ||
                                            invite.membershipStatus === MembershipStatus.NOT_MEMBER) &&
                                            latestInviteByEmail.get(invite.invitedEmail.trim().toLowerCase()) === invite.id && (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={invitingID !== null}
                                                    onClick={() => handleInviteAgain(invite)}
                                                    className="h-8 gap-2 rounded-lg text-xs"
                                                >
                                                    <RefreshCw className={`h-3.5 w-3.5 ${invitingID === invite.id ? "animate-spin" : ""}`} />
                                                    {invitingID === invite.id ? "Inviting..." : "Invite again"}
                                                </Button>
                                            )}
                                        {/* {invite.status === Invites.PENDING && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleAction(invite)}
                                                className="h-8 gap-2 rounded-lg text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                <Ban className="h-3.5 w-3.5" />
                                                Revoke
                                            </Button>
                                        )} */}

                                        {/* {invite.status === Invites.REJECTED && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleAction(invite)}
                                                className="h-8 gap-2 rounded-lg text-xs"
                                            >
                                                <RotateCw className="h-3.5 w-3.5" />
                                                Send new invitation
                                            </Button>
                                        )} */}

                                        {/* {invite.status === Invites.EXPIRED && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleAction(invite)}
                                                className="h-8 gap-2 rounded-lg text-xs"
                                            >
                                                <RotateCw className="h-3.5 w-3.5" />
                                                Resend invitation
                                            </Button>
                                        )} */}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            title="No invitations yet"
                            message="Invitations sent for this document will appear here."
                            icon={Users}
                            variant="compact"
                        />
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
