package models

import (
	"errors"
	"fmt"

	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/entities"
	doc "github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/entities"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/dto"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/response"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type DocumentModel interface {
	CreateDoc(document *doc.Documents) error
	GetDocByID(documentID string) (*doc.Documents, error)
	GetMyAllDocs(userID string) (documents []doc.Documents, err error)
	CheckpointContent(document *doc.Documents, expectedCollabVersion int) (bool, error)
	UpdateDocumentMetadata(documentID, title, category, updatedBy string) error
	DeleteDoc(documentID string) error
	GetRecentlyEdited(userID string, limit int) ([]dto.RecentDocuments, error)
	GetSharedDocuments(userID string) ([]dto.SharedDocuments, error)
	GetMyDocs(userID string) ([]dto.MyDocuments, error)
	GetDocumentForUpdate(tx *gorm.DB, documentID string) (*doc.Documents, error)
	UpdateDocTx(tx *gorm.DB, document *doc.Documents) error
	GetDocumentMembersIncludeOwner(documentIDs []string) (map[string][]dto.Members, error)
}

type documentModel struct {
	db *gorm.DB
}

func NewDocumentModel(db *gorm.DB) DocumentModel {
	return &documentModel{db: db}
}

func (u *documentModel) CreateDoc(document *doc.Documents) error {
	err := u.db.Create(document).Error
	if err != nil {
		return err
	}
	return nil
}

func (u *documentModel) GetDocByID(documentID string) (*doc.Documents, error) {
	var docDetails doc.Documents
	err := u.db.Where("document_id= ?", documentID).First(&docDetails).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("Document not found: %s %w", documentID, response.ErrNotFound)
	}
	if err != nil {
		return nil, fmt.Errorf("Error fetching document details by ID %w", err)
	}
	return &docDetails, nil
}

func (u *documentModel) GetMyAllDocs(userID string) ([]doc.Documents, error) {
	var documents []doc.Documents
	err := u.db.
		Where(
			"owner_id= ? OR document_id IN (?)", userID,
			u.db.Table("permissions").Select("document_id").Where("user_id= ?", userID)).
		Order("updated_at DESC").Find(&documents).Error
	if err != nil {
		return nil, fmt.Errorf("Error fetching documents for user: %w", err)
	}
	return documents, nil
}

func (u *documentModel) CheckpointContent(document *doc.Documents, expectedCollabVersion int) (bool, error) {
	result := u.db.Model(&doc.Documents{}).
		Where("document_id= ? AND collab_version= ?", document.DocumentID, expectedCollabVersion).
		Updates(map[string]interface{}{
			"title":          document.Title,
			"content":        document.Content,
			"category":       document.Category,
			"updated_by":     document.UpdatedBy,
			"collab_version": gorm.Expr("collab_version + 1"),
		})

	if result.Error != nil {
		return false, result.Error
	}

	return result.RowsAffected == 1, nil
}

func (u *documentModel) UpdateDocumentMetadata(documentID, title, category, updatedBy string) error {
	result := u.db.Model(&doc.Documents{}).
		Where("document_id = ?", documentID).
		Updates(map[string]interface{}{
			"title":      title,
			"category":   category,
			"updated_by": updatedBy,
			"updated_at": gorm.Expr("NOW()"),
		})
	if result.Error != nil {
		return result.Error
	}
	if result.RowsAffected != 1 {
		return response.ErrNotFound
	}
	return nil
}

func (u *documentModel) DeleteDoc(documentID string) error {
	result := u.db.Where("document_id= ?", documentID).Delete(&doc.Documents{})
	if result.Error != nil {
		return fmt.Errorf("Error delete document %w", result.Error)
	}
	if result.RowsAffected == 0 {
		return response.ErrNotFound
	}
	return nil
}

func (u *documentModel) GetMyDocs(userID string) ([]dto.MyDocuments, error) {
	documents := make([]dto.MyDocuments, 0)
	err := u.db.Model(&doc.Documents{}).
		Select(`
			documents.document_id AS document_id,
            documents.title AS title,
            documents.category AS category,
            documents.updated_at AS updated_at
		`).
		Where("documents.owner_id= ?", userID).
		Order("documents.updated_at DESC").
		Scan(&documents).Error
	if err != nil {
		return nil, fmt.Errorf("fetching owned docs: %w", err)
	}
	return documents, nil

}

func (u *documentModel) GetRecentlyEdited(userID string, limit int) ([]dto.RecentDocuments, error) {
	documents := make([]dto.RecentDocuments, 0)

	err := u.db.Model(&entities.Documents{}).
		Select(`
            documents.document_id AS document_id,
            documents.title AS title,
            documents.category AS category,
            documents.updated_at AS updated_at,
            documents.owner_id AS owner_id
        `).
		Joins(`
            LEFT JOIN permissions p
                ON p.document_id = documents.document_id
                AND p.user_id = ?
		`, userID).
		Where("documents.owner_id = ? OR p.user_id IS NOT NULL", userID).
		Order("documents.updated_at DESC").
		Limit(limit).
		Scan(&documents).Error

	if err != nil {
		return nil, fmt.Errorf("fetching recent documents: %w", err)
	}

	if len(documents) == 0 {
		return documents, nil
	}

	documentIDs := make([]string, 0, len(documents))

	for _, doc := range documents {
		documentIDs = append(documentIDs, doc.DocumentID)
	}
	// owners and members
	var members []dto.DocumentMemberRow

	err = u.db.Raw(`
		SELECT
			d.document_id AS document_id,
            u.user_id AS user_id,
            u.user_name AS username
        FROM documents d
        JOIN users u ON u.user_id = d.owner_id
        WHERE d.document_id IN ?
		
		UNION
		
		SELECT
			p.document_id AS document_id,
			u.user_id AS user_id,
			u.user_name AS username
		FROM permissions p
        JOIN users u ON u.user_id = p.user_id
        WHERE p.document_id IN ?
		`, documentIDs, documentIDs).Scan(&members).Error

	if err != nil {
		return nil, fmt.Errorf("fetching document collaborators: %w", err)
	}

	memberMap := make(map[string][]dto.Members)

	for _, member := range members {
		memberMap[member.DocumentID] = append(
			memberMap[member.DocumentID],
			dto.Members{
				UserID:   member.UserID,
				Username: member.Username,
			},
		)
	}

	for i := range documents {
		documents[i].Members = memberMap[documents[i].DocumentID]
		if documents[i].Members == nil {
			documents[i].Members = []dto.Members{}
		}
	}
	return documents, nil
}

func (u *documentModel) GetSharedDocuments(userID string) ([]dto.SharedDocuments, error) {
	documents := make([]dto.SharedDocuments, 0)

	err := u.db.Model(&entities.Documents{}).
		Select(`
            documents.document_id AS document_id,
            documents.title AS title,
            documents.category AS category,
            documents.updated_at AS updated_at,
            owner.user_name AS shared_by,
            owner.user_id AS shared_by_id,
            p.role AS role
        `).
		Joins(`
            JOIN permissions p
                ON p.document_id = documents.document_id
                AND p.user_id = ?
        `, userID).
		Joins("JOIN users owner ON owner.user_id = documents.owner_id").
		Where("documents.owner_id <> ?", userID).
		Order("documents.updated_at DESC").
		Scan(&documents).Error

	if err != nil {
		return nil, fmt.Errorf("fetching shared documents: %w", err)
	}

	return documents, nil
}

func (u *documentModel) GetDocumentForUpdate(tx *gorm.DB, documentID string) (*doc.Documents, error) {
	var document doc.Documents

	err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).
		Where("document_id = ?", documentID).
		First(&document).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, fmt.Errorf("Document not found %w", response.ErrNotFound)
	}
	if err != nil {
		return nil, fmt.Errorf("Error fetching document details by ID %w", err)
	}
	return &document, nil
}

func (u *documentModel) UpdateDocTx(tx *gorm.DB, document *doc.Documents) error {
	result := tx.Model(&doc.Documents{}).
		Where("document_id = ?", document.DocumentID).
		Updates(map[string]interface{}{
			"title":          document.Title,
			"content":        document.Content,
			"schema_ver":     document.SchemaVer,
			"updated_by":     document.UpdatedBy,
			"version":        document.Version,
			"collab_version": document.CollabVersion,
		})
	if result.Error != nil {
		return fmt.Errorf("error updating document: %w", result.Error)
	}
	if result.RowsAffected != 1 {
		return response.ErrNotFound
	}
	return nil
}

func (u *documentModel) GetDocumentMembersIncludeOwner(documentIDs []string) (map[string][]dto.Members, error) {
	membersByDocument := make(map[string][]dto.Members)

	if len(documentIDs) == 0 {
		return membersByDocument, nil
	}

	var results []struct {
		DocumentID string `gorm:"column:document_id"`
		UserID     string `gorm:"column:user_id"`
		Username   string `gorm:"column:username"`
	}

	err := u.db.Raw(`
		SELECT
			d.document_id AS document_id,
			u.user_id AS user_id,
			u.user_name AS username
		FROM documents d
		JOIN users u ON u.user_id = d.owner_id
		WHERE d.document_id IN ?

		UNION

		SELECT
			p.document_id AS document_id,
			u.user_id AS user_id,
			u.user_name AS username
		FROM permissions p
		JOIN users u ON u.user_id = p.user_id
		WHERE p.document_id IN ?

		ORDER BY username ASC
	`, documentIDs, documentIDs).Scan(&results).Error

	if err != nil {
		return nil, err
	}

	for _, member := range results {
		membersByDocument[member.DocumentID] = append(
			membersByDocument[member.DocumentID],
			dto.Members{
				UserID:   member.UserID,
				Username: member.Username,
			},
		)
	}

	return membersByDocument, nil
}
