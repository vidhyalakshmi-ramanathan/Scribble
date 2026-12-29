import { apiRequest } from "./api";
import { DashboardResponse, Document, DocumentInvites, DocumentMemberList, DocumentResponse, DocumentVersionDetailRes, DocumentVersionsList, Roles, SharedDocumentsResponse } from "./types";

type ApiResponse<T> = {
    message: string;
    data: T;
};

type CreateDocumentResponse = {
    docID: string;
};

type EditorContent = Record<string, any>;

export async function getMyDocuments(token: string): Promise<DocumentResponse[]> {
    const response = await apiRequest<ApiResponse<DocumentResponse[]>>("/docs/all",
        { method: "GET" },
        token,
    );

    return response.data;
}

export async function createDocument( title: string, content: EditorContent, category: string, token: string ): Promise<CreateDocumentResponse> {
    const response = await apiRequest<ApiResponse<CreateDocumentResponse>>("/docs",
        {
            method: "POST",
            body: JSON.stringify({ title, content, category }),
        },
        token,
    );

    return response.data;
}

export async function getDocument( docID: string, token: string ): Promise<Document> {
    const response = await apiRequest<ApiResponse<Document>>(`/docs/${docID}`,
        { method: "GET" },
        token,
    );

    if (!response.data) {
        throw new Error("Document data was not returned by the server.");
    }

    return response.data;
}

export async function checkpointDocument( docID: string, title: string, content: EditorContent, category: string, collabVersion: number, token: string ): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/checkpoint`,
        {
            method: "PUT",
            body: JSON.stringify({ title, content, category, collabVersion }),
        },
        token,
    );
}

export async function updateDocumentMetadata(docID: string, title: string, category: string, expectedCollabVersion: number, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/metadata`,
        {
            method: "PATCH",
            body: JSON.stringify({ title, category, expectedCollabVersion }),
        },
        token,
    );
}

export async function deleteDocument(docID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/`,
        {
            method: "DELETE",
        },
        token,
    );
}

export async function removeSharedDocument(docID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/members/me`,
        {
            method: "DELETE",
        },
        token,
    );
}

export async function saveVersion(docID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/versions/save`,
        { method: "POST" },
        token,
    );
}

export async function getVersions(docID: string, token: string): Promise<DocumentVersionsList[]> {
    const response = await apiRequest<ApiResponse<DocumentVersionsList[]>>(`/docs/${docID}/versions`,
        { method: "GET" },
        token,
    );

    return response.data;
}

export async function getVersion(docID: string, version: number, token: string): Promise<DocumentVersionDetailRes> {
    const response = await apiRequest<ApiResponse<DocumentVersionDetailRes>>(`/docs/${docID}/versions/${version}`,
        { method: "GET" },
        token,
    );

    if (!response.data) {
        throw new Error("Version data was not returned by the server.");
    }

    return response.data;
}

export async function restoreVersion(docID: string, version: number, expectedCollabVersion: number, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/versions/${version}/restore`,
        {
            method: "POST",
            body: JSON.stringify({ expectedCollabVersion }),
        },
        token,
    );
}

export async function getDashboard(token: string): Promise<DashboardResponse> {
    const response = await apiRequest<ApiResponse<DashboardResponse>>("/user/dashboard",
        { method: "GET" },
        token,
    );

    return response.data;
}

export async function inviteMember(docID: string, email: string, role: Roles, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/invites/`,
        {
            method: "POST",
            body: JSON.stringify({ email, role }),
        },
        token,
    );
}

export async function getDocumentInvitations(docID: string, token: string): Promise<DocumentInvites[]> {
    const response = await apiRequest<ApiResponse<DocumentInvites[]>>(`/docs/${docID}/invites/`,
        {
            method: "GET",
        },
        token,
    );

    return response.data;
}

export async function getDocumentMemberDetails(docID: string, memberID: string, token: string): Promise<DocumentMemberList> {
    const response = await apiRequest<ApiResponse<DocumentMemberList>>(`/docs/${docID}/members/${memberID}`,
        { method: "GET" },
        token
    );

    if (!response.data) {
        throw new Error("Member deatils data was not returned by the server.");
    }

    return response.data;
}

export async function getDocumentMembers(docID: string, token: string): Promise<DocumentMemberList[]> {
    const response = await apiRequest<ApiResponse<DocumentMemberList[]>>(`/docs/${docID}/members/`,
        { method: "GET" },
        token
    );

    return response.data;
}

export async function updateRole( docID: string, memberID: string, role: Roles, token: string ): Promise<void> {
        await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/members/${memberID}`,
            {
                method: "PUT",
                body: JSON.stringify({ role }),
            },
            token
    );
}

export async function removeMember(docID: string, memberID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/members/${memberID}`,
        {
            method: "DELETE",
        },
        token,
    );
}

export async function acceptInvite(docID: string, inviteID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/invites/${inviteID}/accept`,
        { method: "POST" },
        token,
    );
}

export async function declineInvite(docID: string, inviteID: string, token: string): Promise<void> {
    await apiRequest<ApiResponse<unknown>>(`/docs/${docID}/invites/${inviteID}/decline`,
        { method: "POST" },
        token,
    );
}

export async function getSharedDocuments(token: string): Promise<SharedDocumentsResponse> {
    const response = await apiRequest<ApiResponse<SharedDocumentsResponse>>("/user/shared-documents",
        { method: "GET" },
        token,
    );

    return response.data;
}