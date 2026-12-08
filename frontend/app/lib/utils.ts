import { Invites, Roles } from "./types";

export function formatRelativeTime(dateString: string): string {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "recently";
    }

    const diffSeconds = Math.floor(
        (Date.now() - date.getTime()) / 1000,
    );

    if (diffSeconds < 0) {
        return "just now";
    }

    if (diffSeconds < 60) {
        return "just now";
    }

    const minutes = Math.floor(diffSeconds / 60);
    if (minutes < 60) {
        return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
        return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    }

    const days = Math.floor(hours / 24);
    if (days === 1) {
        return "yesterday";
    }

    if (days < 7) {
        return `${days} days ago`;
    }

    return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export function getRoleStyle(roles: Roles): string {
    switch (roles) {
        case Roles.OWNER:
            return "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-500/10 dark:text-violet-400";

        case Roles.ADMIN:
            return "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-500/10 dark:text-orange-400";

        case Roles.EDITOR:
            return "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-400";

        case Roles.VIEWER:
        default:
            return "bg-muted text-muted-foreground ring-border";
    }
};

export const hasPermission = (
    permission: keyof typeof permissions,
    role: Roles
) => {
    return permissions[permission].includes(role);
};

const permissions = {
    canCreatePage: ["OWNER", "ADMIN", "EDITOR"],
    canEditPage: ["OWNER", "ADMIN", "EDITOR"],
    canDeletePage: ["OWNER"],
    canViewPage: ["OWNER", "ADMIN", "EDITOR", "VIEWER"],
    canViewMembers: ["OWNER", "ADMIN", "EDITOR", "VIEWER"],

    canOpenShareDialog: ["OWNER", "ADMIN", "EDITOR", "VIEWER"],
    canInviteMembers: ["OWNER", "ADMIN"],
    canChangeRole: ["OWNER", "ADMIN"],

    canRemoveMember: ["OWNER", "ADMIN"],
};

export function formatExpiryDate(date: string) {
    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Expiration date unavailable";
    }

    return `Expires ${parsedDate.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    })}`;
}

export const statusStyles: Record<Invites, string> = {
    [Invites.PENDING]:
        "bg-amber-500/10 text-amber-600 border-amber-500/20",
    [Invites.ACCEPTED]:
        "border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    [Invites.REJECTED]:
        "bg-red-500/10 text-red-600 border-red-500/20",
    [Invites.EXPIRED]:
        "bg-slate-500/10 text-slate-500 border-slate-500/20",
};