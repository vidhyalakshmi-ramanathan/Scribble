"use client";

import { Check, Clock3, FileText, Mail, X, Inbox } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AllInvitationsDialogProps } from "@/app/lib/props";
import { formatExpiryDate } from "@/app/lib/utils";
import EmptyState from "../common/EmptyState";

export default function AllInvitationsDialog({
    open,
    onOpenChange,
    processingInviteID,
    invitations,
    onRequestAction,
}: AllInvitationsDialogProps) {
    function handleDialogChange(nextOpen: boolean) {
        // Prevent closing while an invitation is being processed.
        if (processingInviteID !== null && !nextOpen) {
            return;
        }
        onOpenChange(nextOpen);
    }

    return (
        <Dialog open={open} onOpenChange={handleDialogChange}>
            <DialogContent
                showCloseButton={false}
                className="flex max-h-[85dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden rounded-2xl border p-0 sm:max-w-[560px]"
            >
                <DialogHeader className="relative px-5 pb-5 pt-6 text-left sm:px-6">
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDialogChange(false)}
                        disabled={processingInviteID !== null}
                        className="absolute right-4 top-4 h-9 w-9 rounded-full text-muted-foreground"
                    >
                        <X className="h-5 w-5" />
                        <span className="sr-only">Close</span>
                    </Button>

                    <div className="flex items-center gap-3 pr-10">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600">
                            <Mail className="h-5 w-5" />
                        </div>

                        <div className="min-w-0">
                            <DialogTitle className="text-lg font-semibold">
                                Your invitations
                            </DialogTitle>

                            <DialogDescription className="mt-1 text-xs">
                                Review your invitations and choose which documents to join.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                <div className="border-t" />

                <div className="flex items-center justify-between px-5 py-4 sm:px-6">
                    <div>
                        <h3 className="text-sm font-semibold">
                            Pending invitations
                        </h3>

                        <p className="mt-1 text-xs text-muted-foreground">
                            Documents shared with you
                        </p>
                    </div>

                    <Badge
                        variant="secondary"
                        className="rounded-full px-3 py-1"
                    >
                        {invitations.length} pending
                    </Badge>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 sm:px-6">
                    {invitations.length > 0 ? (
                        <div className="space-y-3">
                            {invitations.map((invite) => {
                                return (
                                    <div
                                        key={invite.invitationID}
                                        className="rounded-xl border border-slate-200 p-4 transition-colors hover:border-slate-300"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                                <FileText className="h-5 w-5" />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <h4 className="truncate text-sm font-semibold text-slate-800">
                                                    {invite.title}
                                                </h4>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    Invited by {invite.inviterName}
                                                </p>
                                            </div>

                                            <Badge variant="secondary" className="shrink-0">
                                                {invite.role}
                                            </Badge>
                                        </div>

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                <Clock3 className="h-3.5 w-3.5" />
                                                {formatExpiryDate(invite.expiresAt)}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    title="Accept invitation"
                                                    aria-label={`Accept invitation to ${invite.title}`}
                                                    disabled={processingInviteID !== null}
                                                    onClick={() => onRequestAction(invite, "accept")}
                                                    className="h-9 w-9 rounded-lg border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700"
                                                >
                                                    <Check className="h-5 w-5" />
                                                </Button>

                                                <Button
                                                    type="button"
                                                    size="icon"
                                                    variant="outline"
                                                    title="Decline invitation"
                                                    aria-label={`Decline invitation to ${invite.title}`}
                                                    disabled={processingInviteID !== null}
                                                    onClick={() => onRequestAction(invite, "decline")}
                                                    className="h-9 w-9 rounded-lg border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600"
                                                >
                                                    <X className="h-5 w-5" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <EmptyState
                            variant="compact"
                            icon={Inbox}
                            title="You're all caught up!"
                            message="You don't have any pending invitations right now. New invitations will appear here."
                        />
                    )}
                </div>

                <div className="border-t px-5 py-4 sm:px-6">
                    <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                            {invitations.length === 1
                                ? "1 invitation waiting for you"
                                : `${invitations.length} invitations waiting for you`
                            }
                        </p>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => handleDialogChange(false)}
                            disabled={processingInviteID !== null}
                            className="rounded-lg px-5"
                        >
                            Close
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}