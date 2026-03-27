package handler

import (
	"net/http"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/store"
)

type UserHandler struct {
	store *store.Store
}

func NewUserHandler(s *store.Store) *UserHandler {
	return &UserHandler{store: s}
}

func (h *UserHandler) SearchByEmail(w http.ResponseWriter, r *http.Request) {
	email := r.URL.Query().Get("email")
	if email == "" {
		http.Error(w, `{"error":"email parameter is required"}`, http.StatusBadRequest)
		return
	}

	user, err := h.store.SearchUserByEmail(r.Context(), email)
	if err != nil {
		http.Error(w, `{"error":"search failed"}`, http.StatusInternalServerError)
		return
	}

	if user == nil {
		writeJSON(w, http.StatusOK, map[string]interface{}{"users": []interface{}{}})
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"users": []interface{}{user}})
}
