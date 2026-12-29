package handlers

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/documents/services"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/dto"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/middleware"
	"github.com/vidhyalakshmi-ramanathan/SCRIBHYA-Editor/internal/response"
)

type RoleHandler struct {
	service services.RoleService
}

func NewRoleHandler(service services.RoleService) *RoleHandler {
	return &RoleHandler{service: service}
}

func (h *RoleHandler) GetMemberDetails(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	memberID := chi.URLParam(r, "memberID")
	if memberID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter userID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	member, err := h.service.GetMemberDetails(claims.UserID, memberID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Member Detail Retrieved!",
		Data:    member,
	})
}

func (h *RoleHandler) GetMembersList(w http.ResponseWriter, r *http.Request) {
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
	membersList, err := h.service.GetMembersList(claims.UserID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Members list retrieved!",
		Data:    membersList,
	})
}

func (h *RoleHandler) UpdateRole(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	memberID := chi.URLParam(r, "memberID")
	if memberID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter userID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	var role dto.UpdateRoleReq
	if err := json.NewDecoder(r.Body).Decode(&role); err != nil {
		response.Status(w, http.StatusBadRequest, "The JSON in the request is invalid")
		return
	}
	err := h.service.UpdateRole(claims.UserID, memberID, docID, role.Role)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusCreated, dto.APIResponse{
		Message: "Member role updated successfully!",
	})
}

func (h *RoleHandler) DeleteMember(w http.ResponseWriter, r *http.Request) {
	docID := chi.URLParam(r, "docID")
	if docID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	memberID := chi.URLParam(r, "memberID")
	if memberID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter userID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	err := h.service.DeleteMember(claims.UserID, memberID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Member Deleted Successfully!",
	})
}

func (h *RoleHandler) LeaveDocument(w http.ResponseWriter, r *http.Request) {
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
	err := h.service.LeaveDocument(claims.UserID, docID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Document removed from your workspace successfully!",
	})
}

func (h *RoleHandler) CreateInvite(w http.ResponseWriter, r *http.Request) {
	documentID := chi.URLParam(r, "docID")
	if documentID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}

	var req *dto.AddUserRoleReq

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		response.Status(w, http.StatusBadRequest, "The JSON in the request is invalid")
		return
	}

	if err := h.service.CreateInvite(claims.UserID, documentID, req.Email, req.Role); err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusCreated, dto.APIResponse{
		Message: "Invited Member Successfully!",
	})
}

func (h *RoleHandler) GetDocumentInvitations(w http.ResponseWriter, r *http.Request) {
	documentID := chi.URLParam(r, "docID")
	if documentID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter docID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}

	invites, err := h.service.GetDocumentInvitations(claims.UserID, documentID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Sent Invites Retrieved!",
		Data:    invites,
	})
}

func (h *RoleHandler) GetInvites(w http.ResponseWriter, r *http.Request) {
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}

	invites, err := h.service.GetMyInvites(claims.UserID)
	if err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Invites Retrieved!",
		Data:    invites,
	})
}

func (h *RoleHandler) AcceptInvite(w http.ResponseWriter, r *http.Request) {
	inviteID := chi.URLParam(r, "inviteID")
	if inviteID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter inviteID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	if err := h.service.AcceptInvite(claims.UserID, inviteID); err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Member Added Successfully!",
	})
}

func (h *RoleHandler) DeclineInvite(w http.ResponseWriter, r *http.Request) {
	inviteID := chi.URLParam(r, "inviteID")
	if inviteID == "" {
		response.Status(w, http.StatusBadRequest, "Request parameter inviteID is required")
		return
	}
	claims, ok := middleware.GetClaims(r.Context())
	if !ok {
		response.Status(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	if err := h.service.DeclineInvite(claims.UserID, inviteID); err != nil {
		response.Error(w, err)
		return
	}
	response.JSON(w, http.StatusOK, dto.APIResponse{
		Message: "Invitation declined successfully!",
	})
}
