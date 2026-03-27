package handler

import (
	"encoding/json"
	"net/http"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/auth"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/model"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/store"
)

type AuthHandler struct {
	auth  *auth.Auth
	store *store.Store
}

func NewAuthHandler(a *auth.Auth, s *store.Store) *AuthHandler {
	return &AuthHandler{auth: a, store: s}
}

type verifyRequest struct {
	IDToken string `json:"idToken"`
}

type verifyResponse struct {
	Token string     `json:"token"`
	User  model.User `json:"user"`
}

func (h *AuthHandler) Verify(w http.ResponseWriter, r *http.Request) {
	var req verifyRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, `{"error":"invalid request body"}`, http.StatusBadRequest)
		return
	}

	googleUser, err := h.auth.VerifyGoogleIDToken(r.Context(), req.IDToken)
	if err != nil {
		http.Error(w, `{"error":"invalid Google ID token"}`, http.StatusUnauthorized)
		return
	}

	user := model.User{
		GoogleID:    googleUser.GoogleID,
		Email:       googleUser.Email,
		DisplayName: googleUser.DisplayName,
		PictureURL:  googleUser.PictureURL,
	}
	if err := h.store.UpsertUser(r.Context(), user); err != nil {
		http.Error(w, `{"error":"failed to save user"}`, http.StatusInternalServerError)
		return
	}

	sessionToken, err := h.auth.IssueSessionToken(googleUser)
	if err != nil {
		http.Error(w, `{"error":"failed to issue token"}`, http.StatusInternalServerError)
		return
	}

	writeJSON(w, http.StatusOK, verifyResponse{
		Token: sessionToken,
		User:  user,
	})
}
