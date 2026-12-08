package models

import (
	"errors"
	"fmt"
	"time"

	auth "github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/auth/entities"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/entities"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/dto"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/enums"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/response"
	"gorm.io/gorm"
)

type RoleModel interface {
	AddMemberRole(tx *gorm.DB, user *entities.Permissions) error
	GetMemberDetails(userID, documentID string) (*entities.Permissions, error)
	GetMembersList(documentID string) ([]dto.MemberDetailRes, error)
	UpdateRole(userID, documentID string, role enums.Roles) error
	DeleteMember(userID, documentID string) error
	AddInvite(invite *auth.DocumentInvites) error
	FindInviteByID(id string) (*auth.DocumentInvites, error)
	FindInvitesByDocumentID(documentID string) ([]dto.DocumentInvites, error)
	FindPendingByEmail(invitedEmail string) ([]auth.DocumentInvites, error)
	UpdateInviteStatus(tx *gorm.DB, id string, status enums.Invites) error
	GetPendingInvites(email string) ([]dto.PendingInvites, error)
	ExpireInviteIfNeeded(id string) error
}

type roleModel struct {
	db *gorm.DB
}

func NewRoleModel(db *gorm.DB) RoleModel {
	return &roleModel{db: db}
}

func (u *roleModel) AddMemberRole(tx *gorm.DB, user *entities.Permissions) error {
	err := tx.Create(user).Error
	if err != nil {
		return err
	}
	return nil
}

// GetMemberDetails function gives the specific user'role of a document
func (u *roleModel) GetMemberDetails(userID, documentID string) (*entities.Permissions, error) {
	var user *entities.Permissions
	err := u.db.Where("user_id= ? AND document_id= ?", userID, documentID).First(&user).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("Member not found %w", response.ErrNotFound)
	}
	if err != nil {
		return nil, fmt.Errorf("Error fetching user details %w", err)
	}
	return user, nil
}

func (u *roleModel) GetMembersList(documentID string) ([]dto.MemberDetailRes, error) {
	var members []dto.MemberDetailRes
	err := u.db.Raw(`
		SELECT
			 p.user_id AS user_id,
            p.document_id AS document_id,
            users.user_name AS username,
            users.email AS email,
            p.role AS role
        FROM permissions p
        JOIN users ON users.user_id = p.user_id
        WHERE p.document_id = ?

		UNION

		SELECT
            d.owner_id AS user_id,
            d.document_id AS document_id,
            users.user_name AS username,
            users.email AS email,
            'owner' AS role
        FROM documents d
        JOIN users ON users.user_id = d.owner_id
        WHERE d.document_id = ?

		`, documentID, documentID).Scan(&members).Error

	if err != nil {
		return nil, fmt.Errorf("Error fetching document members: %w", err)
	}
	return members, nil
}

func (u *roleModel) UpdateRole(userID, documentID string, role enums.Roles) error {
	err := u.db.Model(&entities.Permissions{}).Where("user_id= ? AND document_id= ?", userID, documentID).Updates(map[string]interface{}{
		"role": role,
	}).Error
	if err != nil {
		return fmt.Errorf("Error updating role %w", err)
	}
	return nil
}

func (u *roleModel) DeleteMember(userID, documentID string) error {
	err := u.db.Where("user_id= ? AND document_id= ?", userID, documentID).Delete(&entities.Permissions{})
	if err.Error != nil {
		return fmt.Errorf("Error delete member %w", err.Error)
	}
	if err.RowsAffected == 0 {
		return response.ErrNotFound
	}
	return nil
}

func (u *roleModel) AddInvite(invite *auth.DocumentInvites) error {
	err := u.db.Create(invite).Error
	if err != nil {
		return fmt.Errorf("Error adding invite %w", err)
	}
	return nil
}

func (u *roleModel) FindInviteByID(id string) (*auth.DocumentInvites, error) {
	var invite *auth.DocumentInvites
	err := u.db.Where("id= ?", id).First(&invite).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("Invite not found %w", response.ErrNotFound)
	}
	if err != nil {
		return nil, fmt.Errorf("Error fetching user invite %w", err)
	}
	return invite, nil
}

func (u *roleModel) FindInvitesByDocumentID(documentID string) ([]dto.DocumentInvites, error) {
	var invites []dto.DocumentInvites
	err := u.db.Model(&auth.DocumentInvites{}).
		Where(
			"document_id = ? AND status = ? AND expires_at <= ?",
			documentID,
			enums.InvitePending,
			time.Now(),
		).
		Update("status", enums.InviteExpired).Error
	if err != nil {
		return nil, fmt.Errorf("Error updating expired invitations: %w", err)
	}
	err = u.db.Model(&auth.DocumentInvites{}).
		Select(`
            i.id AS id,
            i.document_id AS document_id,
            i.invited_email AS invited_email,
            i.role AS role,
            inviter.user_name AS inviter_name,
            i.invited_by AS invited_by,
            i.status AS status,
			CASE
				WHEN p.user_id IS NOT NULL THEN 'active'
				WHEN i.status = ? THEN 'left'
				WHEN i.status = ? THEN 'pending'
				ELSE 'not_member'
			END AS membership_status,
            i.expires_at AS expires_at,
            i.created_at AS created_at
        `, enums.InviteAccepted, enums.InvitePending).
		Table("document_invites i").
		Joins("LEFT JOIN users invited_user ON LOWER(invited_user.email) = LOWER(i.invited_email)").
		Joins("LEFT JOIN permissions p ON p.user_id = invited_user.user_id AND p.document_id = i.document_id").
		Joins("LEFT JOIN users inviter ON inviter.user_id = i.invited_by").
		Where("i.document_id = ?", documentID).
		Order("i.created_at DESC").
		Scan(&invites).Error

	if err != nil {
		return nil, fmt.Errorf("Error fetching document invitations: %w", err)
	}
	return invites, nil
}

func (u *roleModel) FindPendingByEmail(invitedEmail string) ([]auth.DocumentInvites, error) {
	var invites []auth.DocumentInvites
	err := u.db.Where("invited_email= ? AND status= ?", invitedEmail, enums.InvitePending).Find(&invites).Error
	if err != nil {
		return nil, fmt.Errorf("Error fetching pending invites %w", err)
	}
	return invites, nil
}

func (u *roleModel) UpdateInviteStatus(tx *gorm.DB, id string, status enums.Invites) error {
	err := tx.Model(&auth.DocumentInvites{}).
		Where("id= ? AND status= ? AND expires_at > ?", id, enums.InvitePending, time.Now()).
		Update("status", status)
	if err.Error != nil {
		return err.Error
	}
	if err.RowsAffected == 0 {
		return response.ErrInviteNotPendingOrExpired
	}
	return nil
}

func (u *roleModel) GetPendingInvites(email string) ([]dto.PendingInvites, error) {
	now := time.Now()

	err := u.db.Model(&auth.DocumentInvites{}).
		Where("LOWER(invited_email) = LOWER(?)", email).
		Where("status = ?", enums.InvitePending).
		Where("expires_at <= ?", now).
		Update("status", enums.InviteExpired).Error

	if err != nil {
		return nil, fmt.Errorf("Error updating expired invitations: %w", err)
	}

	invites := make([]dto.PendingInvites, 0)

	err = u.db.Model(&auth.DocumentInvites{}).
		Select(`
            i.id AS invitation_id,
            i.document_id AS document_id,
            d.title AS title,
			i.invited_email AS invited_email,
            inviter.user_name AS inviter_name,
            inviter.user_id AS invited_by,
            i.role AS role,
            i.expires_at AS expires_at,
            i.created_at AS created_at,
			i.status AS status
        `).
		Table("document_invites i").
		Joins("JOIN documents d ON d.document_id = i.document_id").
		Joins("LEFT JOIN users inviter ON inviter.user_id = i.invited_by").
		Where("LOWER(i.invited_email) = LOWER(?)", email).
		Where("i.status = ?", enums.InvitePending).
		Where("i.expires_at > ?", now).
		Order("i.created_at DESC").
		Scan(&invites).Error

	if err != nil {
		return nil, fmt.Errorf("Erro fetching pending invitations: %w", err)
	}

	return invites, nil
}

func (u *roleModel) ExpireInviteIfNeeded(id string) error {
	err := u.db.Model(&auth.DocumentInvites{}).
		Where("id= ? AND status= ? AND expires_at <= ?", id, enums.InvitePending, time.Now()).
		Update("status", enums.InviteExpired)

	return err.Error
}
