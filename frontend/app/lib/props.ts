import { LucideIcon } from "lucide-react";
import { Document, Members, MyDocument, PendingInvite, RecentDocument, SharedDocument } from "./types";

export type DashboardContentProps = {
    documents: MyDocument[];
    searchQuery: string;
    recentDocuments: RecentDocument[];
    sharedDocuments: SharedDocument[];
    pendingInvites: PendingInvite[];
    refreshDashboard: () => Promise<boolean>;
};

export type RecentDocumentsProps = {
    documents: RecentDocument[];
    searchQuery: string;
    onCreateDocument?: () => void;
};

export type ShareDocumentDialogProps = {
    documentID: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export type VersionHistoryDialogProps = {
    docID: string;
    token: string;
    collabVersion: number;
    open: boolean;
    readOnly: boolean;
    onOpenChange: (open: boolean) => void;
    onRestored: (document: Document) => void;
};

export type ManageInvitationsDialogProps = {
    documentID: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export type AvatarGroupProps = {
    members: Members[];
    ownerID: string;
    currentUserID: string;
    max?: number;
};

export type UserAvatarProps = {
    userID: string;
    name: string;
    isOwner?: boolean;
    isYou?: boolean;
    color?: string;
    tooltipText?: string;
}

export type OnlineCollaboratorsProps = {
    collaborators: {
        userID: string;
        name: string;
        color: string;
    }[];
    max?: number;
}

export type HeaderProps = {
  onMenuClick: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
};

export type AllInvitationsDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    processingInviteID: string | null;
    invitations: PendingInvite[];
    onRequestAction: (
        invite: PendingInvite,
        action: "accept" | "decline"
    ) => void;
}

export type ErrorStateProps = {
    message?: string;
    title?: string;
    onRetry?: () => void | Promise<void>;
};

export type EmptyStateProps = {
    title?: string;
    message?: string;
    actionLabel?: string;
    onAction?: () => void;
    variant?: "page" | "compact";
    icon?: LucideIcon;
};

export type LoadingStateProps = {
    message?: string;
};

export type NotFoundProps = {
    title?: string;
    message?: string;
};

export interface AccessDeniedProps {
    onGoBack: () => void;
}