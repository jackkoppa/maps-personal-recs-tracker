package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/store"
)

type SharingHandler struct {
	store *store.Store
}

func NewSharingHandler(s *store.Store) *SharingHandler {
	return &SharingHandler{store: s}
}

func (h *SharingHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())

	sharedWith, err := h.store.ListSharedWith(r.Context(), userID)
	if err != nil {
		http.Error(w, `{"error":"failed to list sharing"}`, http.StatusInternalServerError)
		return
	}

	sharedBy, err := h.store.ListSharedBy(r.Context(), userID)
	if err != nil {
		http.Error(w, `{"error":"failed to list sharing"}`, http.StatusInternalServerError)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"sharedWith": sharedWith,
		"sharedBy":   sharedBy,
	})
}

type addShareRequest struct {
	TargetUserID string `json:"targetUserId"`
}

func (h *SharingHandler) Add(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())

	var req addShareRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"invalid request body"}`, http.StatusBadRequest)
		return
	}

	if req.TargetUserID == "" {
		http.Error(w, `{"error":"targetUserId is required"}`, http.StatusBadRequest)
		return
	}

	if req.TargetUserID == userID {
		http.Error(w, `{"error":"cannot share with yourself"}`, http.StatusBadRequest)
		return
	}

	// Verify target user exists
	targetUser, err := h.store.GetUser(r.Context(), req.TargetUserID)
	if err != nil {
		http.Error(w, `{"error":"failed to verify user"}`, http.StatusInternalServerError)
		return
	}
	if targetUser == nil {
		http.Error(w, `{"error":"user not found"}`, http.StatusNotFound)
		return
	}

	if err := h.store.AddShare(r.Context(), userID, req.TargetUserID); err != nil {
		http.Error(w, `{"error":"failed to add sharing"}`, http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *SharingHandler) Remove(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())
	targetID := chi.URLParam(r, "userId")

	if err := h.store.RemoveShare(r.Context(), userID, targetID); err != nil {
		http.Error(w, `{"error":"failed to remove sharing"}`, http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *SharingHandler) ListSharedPOIs(w http.ResponseWriter, r *http.Request) {
	requesterID := GetUserID(r.Context())
	ownerID := chi.URLParam(r, "userId")

	// Verify the owner has shared with the requester
	hasAccess, err := h.store.HasShareAccess(r.Context(), ownerID, requesterID)
	if err != nil {
		http.Error(w, `{"error":"failed to check access"}`, http.StatusInternalServerError)
		return
	}
	if !hasAccess {
		http.Error(w, `{"error":"access denied"}`, http.StatusForbidden)
		return
	}

	pois, err := h.store.ListPOIs(r.Context(), ownerID)
	if err != nil {
		http.Error(w, `{"error":"failed to list POIs"}`, http.StatusInternalServerError)
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"pois": pois})
}
