package handlers

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/collaboration"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/entities"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/services"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/dto"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/middleware"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/response"
	"gorm.io/datatypes"
)

type DocumentHandler struct {
	service services.DocumentService
	hub     *collaboration.Hub
}

func NewDocumentHandler(service services.DocumentService, hub *collaboration.Hub) *DocumentHandler {
	return &DocumentHandler{service: service, hub: hub}
}

func (h *DocumentHandler) CreateDoc(w http.ResponseWriter, r *http.Request) {
	var docData dto.CreateDocuReq
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	if err := json.NewDecoder(r.Body).Decode(&docData); err != nil {
		response.Status(w, http.StatusBadRequest, "The JSON in the request is invalid")
		return
	}

	document := entities.Documents{
		DocumentID:    uuid.New().String(),
		Title:         docData.Title,
		Content:       datatypes.JSON(docData.Content),
		Category:      docData.Category,
		OwnerID:       claims.UserID,
		UpdatedBy:     claims.UserID,
		SchemaVer:     1,
		Version:       0,
		CollabVersion: 0,
	}
	docID, err := h.service.CreateDoc(claims.UserID, &document)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusCreated, dto.APIResponse{
		Message: "Document Created Successfully!",
		Data:    map[string]string{"docID": docID},
	})
}

func (h *DocumentHandler) GetDocByID(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	docDetails, err := h.service.GetDocByID(claims.UserID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Document Retrieved Successfully!",
		Data:    docDetails,
	})
}

func (h *DocumentHandler) GetMyAllDocs(w http.ResponseWriter, r *http.Request) {
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	docDetails, err := h.service.GetMyAllDocs(claims.UserID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Documents list retrieved for a user!",
		Data:    docDetails,
	})
}

func (h *DocumentHandler) CheckpointContent(w http.ResponseWriter, r *http.Request) {
	var docData dto.CheckpointContentReq
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	if err := json.NewDecoder(r.Body).Decode(&docData); err != nil {
		response.Status(w, http.StatusBadRequest, "The JSON in the request is invalid")
		return
	}
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	if docData.CollabVersion == nil || *docData.CollabVersion < 0 {
		response.Status(w, http.StatusBadRequest, "A valid collaboration version is required")
		return
	}
	document := entities.Documents{
		DocumentID:    docID,
		Title:         docData.Title,
		Content:       datatypes.JSON(docData.Content),
		Category:      docData.Category,
		UpdatedBy:     claims.UserID,
		CollabVersion: *docData.CollabVersion,
	}
	err := h.service.CheckpointContent(claims.UserID, &document)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Document Updated Successfully!",
	})
}

func (h *DocumentHandler) UpdateDocMetadata(w http.ResponseWriter, r *http.Request) {
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	var request struct {
		Title                 string `json:"title"`
		Category              string `json:"category"`
		ExpectedCollabVersion *int   `json:"expectedCollabVersion"`
	}
	if err := json.NewDecoder(r.Body).Decode(&request); err != nil {
		response.Status(w, http.StatusBadRequest, "The JSON in the request is invalid")
		return
	}
	if request.ExpectedCollabVersion == nil || *request.ExpectedCollabVersion < 0 {
		response.Error(w, &response.ValidationError{Message: "A valid expectedCollabVersion is required"})
		return
	}
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	if err := h.service.UpdateDocumentMetadata(claims.UserID, docID, request.Title, request.Category, *request.ExpectedCollabVersion); err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{Message: "Document metadata updated successfully!"})
}

func (h *DocumentHandler) DeleteDoc(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	if err := h.service.DeleteDoc(claims.UserID, docID); err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Document Deleted Successfully!",
	})
}

func (h *DocumentHandler) GetVersion(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	versionParam := chi.URLParam(r, "version")
	if versionParam == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter version is required")
		return
	}
	version, err := strconv.Atoi(versionParam)
	if err != nil || version < 1 {
		response.Status(w, http.StatusBadRequest, "Invalid version")
		return
	}
	documentVersionDetail, err := h.service.GetVersion(claims.UserID, docID, version)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Retrieved document version!",
		Data:    documentVersionDetail,
	})
}

func (h *DocumentHandler) GetVersions(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	versions, err := h.service.GetVersions(claims.UserID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Retrieved document history!",
		Data:    versions,
	})
}

func (h *DocumentHandler) RestoreVersion(w http.ResponseWriter, r *http.Request) {
	var req dto.RestoreVersionReq

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.Status(w, http.StatusBadRequest, "Invalid JSON body")
		return
	}
	if req.ExpectedCollabVersion == nil || *req.ExpectedCollabVersion < 0 {
		response.Status(w, http.StatusBadRequest, "A valid expectedCollabVersion is required")
		return
	}

	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	versionParam := chi.URLParam(r, "version")
	if versionParam == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter version is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	version, err := strconv.Atoi(versionParam)
	if err != nil || version < 1 {
		response.Status(w, http.StatusBadRequest, "Invalid version")
		return
	}
	err = h.service.RestoreVersion(claims.UserID, docID, version, *req.ExpectedCollabVersion)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Document restored successfully!",
	})
}

func (h *DocumentHandler) SaveVersion(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}

	err := h.service.SaveVersion(claims.UserID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Version Saved successfully!",
	})
}
