export type EditorMark = {
    type: string;
    attrs?: Record<string, any>;
};

export type EditorNode = {
    type: string;
    text?: string;
    content?: EditorNode[];
    attrs?: Record<string, any>;
    marks?: EditorMark[];
};

export type DocumentContent = EditorNode;

export type CollaboratorPresence = {
    userID: string;
    name: string;
    color: string;
};

export type Document = {
    documentID: string;
    title: string;
    content:  DocumentContent;
    collabVersion: number;
    ownerID: string;
    version: number;
    category: string;
    createdAt: string;
    updatedAt: string;
    deletedAt: {
        Time: string;
        Valid: boolean;
    };
    updatedBy: string;
};

export type DocumentResponse = {
    documentID: string;
    title: string;
    collabVersion: number;
    ownerID: string;
    version: number;
    category: string;
    updatedAt: string;
    updatedBy: string;
    members: Members[];
};

export type DocumentVersionDetailRes = {
    id: string;
    docID: string;
    version: number;
    title: string;
    content: DocumentContent;
    schemaVer: number;
    modifiedByUserID: string;
    modifiedByUserName: string;
    createdAt: string;
};

export type DocumentVersionsList = {
    id: string;
    docID: string;
    version: number;
    title: string;
    schemaVer: number;
    modifiedByUserID: string;
    modifiedByUserName: string;
    createdAt: string;
};

export interface MyDocument {
    documentID: string;
    title: string;
    category: string;
    updatedAt: string;
}

export interface Members {
    userID: string;
    username: string;
}

export interface RecentDocument {
    documentID: string;
    title: string;
    category: string;
    updatedAt: string;
    ownerID: string;
    members: Members[];
}

export interface SharedDocument {
    documentID: string;
    title: string;
    category: string;
    updatedAt: string;
    sharedBy: string;
    sharedByID: string;
    role: Roles;
}

export interface PendingInvite {
    invitationID: string;
    documentID: string;
    title: string;
    role: Roles;
    invitedEmail: string;
    inviterName: string;
    invitedBy: string;
    status: string;
    expiresAt: string;
    createdAt: string;
}

export interface DashboardResponse {
    myDocuments: MyDocument[];
    recentDocuments: RecentDocument[];
    sharedDocuments: SharedDocument[];
    pendingInvites: PendingInvite[];
}

export interface DocumentMemberList {
	userID: string;
    username: string;
    email: string;
    documentID: string;
	role: Roles;
}

export enum Roles {
	OWNER = 'owner',
    ADMIN = 'admin',
	EDITOR = 'editor',
	VIEWER = 'viewer',
}

export enum Invites {
	PENDING = 'pending',
    EXPIRED = 'expired',
	ACCEPTED = 'accepted',
	REJECTED = 'rejected',
}

export enum MembershipStatus {
    NOT_MEMBER = "not_member",
	LEFT = "left",
    PENDING = "pending",
    ACTIVE = "active",
}

export interface SharedDocumentsResponse {
    sharedDocuments: SharedDocument[];
}

export interface DocumentInvites {
    id: string;
    documentID: string;
    invitedEmail: string;
    role: Roles;
    invitedBy: string;
    inviterName: string;
    status: Invites;
    membershipStatus: MembershipStatus;
    expiresAt: string;
    createdAt: string;
}