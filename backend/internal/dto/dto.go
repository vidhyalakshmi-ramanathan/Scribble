package dto

import (
	"encoding/json"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/enums"
	"gorm.io/datatypes"
)

type APIResponse struct {
	Message string      `json:"message"`
	Data    interface{} `json:"data,omitempty"`
}

type ClaimsData struct {
	UserID   string `json:"user_id"`
	Username string `json:"username"`
	jwt.RegisteredClaims
}

type DashboardResponse struct {
	MyDocuments     []MyDocuments     `json:"myDocuments"`
	RecentDocuments []RecentDocuments `json:"recentDocuments"`
	SharedDocuments []SharedDocuments `json:"sharedDocuments"`
	PendingInvites  []PendingInvites  `json:"pendingInvites"`
}

type Members struct {
	UserID   string `json:"userID"`
	Username string `json:"username"`
}

type DocumentMemberRow struct {
	DocumentID string `gorm:"column:document_id"`
	UserID     string `gorm:"column:user_id"`
	Username   string `gorm:"column:username"`
}

type MyDocuments struct {
	DocumentID string    `json:"documentID" gorm:"column:document_id"`
	Title      string    `json:"title" gorm:"column:title"`
	Category   string    `json:"category" gorm:"column:category"`
	UpdatedAt  time.Time `json:"updatedAt" gorm:"column:updated_at"`
}

type RecentDocuments struct {
	DocumentID string    `json:"documentID" gorm:"column:document_id"`
	Title      string    `json:"title" gorm:"column:title"`
	Category   string    `json:"category" gorm:"column:category"`
	UpdatedAt  time.Time `json:"updatedAt" gorm:"column:updated_at"`
	OwnerID    string    `json:"ownerID" gorm:"column:owner_id"`
	Members    []Members `json:"members" gorm:"-"`
}

type SharedDocuments struct {
	DocumentID string      `json:"documentID" gorm:"column:document_id"`
	Title      string      `json:"title" gorm:"column:title"`
	Category   string      `json:"category" gorm:"column:category"`
	UpdatedAt  time.Time   `json:"updatedAt" gorm:"column:updated_at"`
	SharedBy   string      `json:"sharedBy" gorm:"column:shared_by"`
	SharedByID string      `json:"sharedByID" gorm:"column:shared_by_id"`
	Role       enums.Roles `json:"role" gorm:"column:role"`
}

type PendingInvites struct {
	InvitationID string        `json:"invitationID" gorm:"column:invitation_id"`
	DocumentID   string        `json:"documentID" gorm:"column:document_id"`
	Title        string        `json:"title" gorm:"column:title"`
	Role         enums.Roles   `json:"role" gorm:"column:role"`
	InvitedEmail string        `json:"invitedEmail" gorm:"column:invited_email"`
	InviterName  string        `json:"inviterName" gorm:"column:inviter_name"`
	InvitedBy    string        `json:"invitedBy" gorm:"column:invited_by"`
	Status       enums.Invites `json:"status" gorm:"column:status"`
	ExpiresAt    time.Time     `json:"expiresAt" gorm:"column:expires_at"`
	CreatedAt    time.Time     `json:"createdAt" gorm:"column:created_at"`
}

type DocumentResponse struct {
	DocumentID    string    `json:"documentID"`
	Title         string    `json:"title"`
	CollabVersion int       `json:"collabVersion"`
	OwnerID       string    `json:"ownerID"`
	Version       int       `json:"version"`
	Category      string    `json:"category"`
	UpdatedAt     time.Time `json:"updatedAt"`
	UpdatedBy     string    `json:"updatedBy"`
	Members       []Members `json:"members"`
}

type DocumentDetails struct {
	DocumentID    string         `json:"documentID"`
	Title         string         `json:"title"`
	Content       datatypes.JSON `json:"content"`
	CollabVersion int            `json:"collabVersion"`
	OwnerID       string         `json:"ownerID"`
	Version       int            `json:"version"`
	Category      string         `json:"category"`
	CreatedAt     time.Time      `json:"createdAt"`
	UpdatedAt     time.Time      `json:"updatedAt"`
	DeletedAt     *time.Time     `json:"deletedAt"`
	UpdatedBy     string         `json:"updatedBy"`
}

type CheckpointContentReq struct {
	Title         string          `json:"title"`
	Content       json.RawMessage `json:"content"`
	Category      string          `json:"category"`
	CollabVersion *int            `json:"collabVersion"`
}

type CreateDocuReq struct {
	Title    string          `json:"title"`
	Content  json.RawMessage `json:"content"`
	Category string          `json:"category"`
}

type DocumentSuccessRes struct {
	DocumentID string    `json:"documentID"`
	Title      string    `json:"title"`
	Version    int       `json:"version"`
	UpdatedAt  time.Time `json:"updatedAt"`
	UpdatedBy  string    `json:"updatedBy"`
}
type RestoreVersionReq struct {
	ExpectedCollabVersion *int `json:"expectedCollabVersion"`
}

type AddUserRoleReq struct {
	Email string      `json:"email"`
	Role  enums.Roles `json:"role"`
}

type VersionsList struct {
	ID                 string    `json:"id" gorm:"column:id"`
	DocumentID         string    `json:"docID" gorm:"column:document_id"`
	Version            int       `json:"version" gorm:"column:version"`
	Title              string    `json:"title" gorm:"column:title"`
	ModifiedByUserID   string    `json:"modifiedByUserID" gorm:"column:modified_by_user_id"`
	ModifiedByUserName *string   `json:"modifiedByUserName" gorm:"column:modified_by_user_name"`
	SchemaVer          int       `json:"schemaVer" gorm:"column:schema_ver"`
	CreatedAt          time.Time `json:"createdAt" gorm:"column:created_at"`
	// Content            string    `json:"content"`
}

type VersionDetailRes struct {
	ID               string         `json:"id" gorm:"column:id"`
	DocumentID       string         `json:"docID" gorm:"column:document_id"`
	Version          int            `json:"version" gorm:"column:version"`
	Title            string         `json:"title" gorm:"column:title"`
	Content          datatypes.JSON `json:"content" gorm:"column:content"`
	SchemaVer        int            `json:"schemaVer" gorm:"column:schema_ver"`
	ModifiedByUserID string         `json:"modifiedByUserID" gorm:"column:modified_by_user_id"`
	ModifiedByName   string         `json:"modifiedByUserName" gorm:"column:modified_by_user_name"`
	CreatedAt        time.Time      `json:"createdAt" gorm:"column:created_at"`
}

type MemberDetailRes struct {
	UserID     string      `json:"userID" gorm:"column:user_id"`
	Username   string      `json:"username" gorm:"column:username"`
	Email      string      `json:"email" gorm:"column:email"`
	DocumentID string      `json:"documentID" gorm:"column:document_id"`
	Role       enums.Roles `json:"role" gorm:"column:role"`
}

type UpdateRoleReq struct {
	Role enums.Roles `json:"role"`
}

type WSMessage struct {
	Type  string   `json:"type"`
	Data  EditData `json:"data,omitempty"`
	Error *WSError `json:"error,omitempty"`
}

type EditData struct {
	BaseCollabVersion int             `json:"baseCollabVersion"`
	Content           json.RawMessage `json:"content"`
}

type WSError struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type BroadcastMessage struct {
	Type string        `json:"type"`
	Data BroadcastData `json:"data,omitempty"`
}

type BroadcastData struct {
	DocumentID    string         `json:"document_id"`
	CollabVersion int            `json:"collabVersion"`
	Content       datatypes.JSON `json:"content"`
	Title         string         `json:"title"`
}

type AuthorizeRequest struct {
	DocumentID string `json:"documentID"`
	Access     string `json:"access"`
}

type AuthorizeResponse struct {
	Authorized bool        `json:"authorized"`
	Role       enums.Roles `json:"role"`
	DocumentID string      `json:"documentID"`
}

type DocumentInvites struct {
	ID               string                 `json:"id" gorm:"column:id"`
	DocumentID       string                 `json:"documentID" gorm:"column:document_id"`
	InvitedEmail     string                 `json:"invitedEmail" gorm:"column:invited_email"`
	Role             enums.Roles            `json:"role" gorm:"column:role"`
	InvitedBy        string                 `json:"invitedBy" gorm:"column:invited_by"`
	InviterName      string                 `json:"inviterName" gorm:"column:inviter_name"`
	Status           enums.Invites          `json:"status" gorm:"column:status"`
	MembershipStatus enums.MembershipStatus `json:"membershipStatus" gorm:"column:membership_status"`
	ExpiresAt        time.Time              `json:"expiresAt" gorm:"column:expires_at"`
	CreatedAt        time.Time              `json:"createdAt" gorm:"column:created_at"`
}
