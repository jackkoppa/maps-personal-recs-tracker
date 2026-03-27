package handler

import (
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/model"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/store"
)

type POIHandler struct {
	store *store.Store
}

func NewPOIHandler(s *store.Store) *POIHandler {
	return &POIHandler{store: s}
}

func (h *POIHandler) List(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())
	pois, err := h.store.ListPOIs(r.Context(), userID)
	if err != nil {
		http.Error(w, `{"error":"failed to list POIs"}`, http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"pois": pois})
}

func (h *POIHandler) Create(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())

	var poi model.POI
	if err := json.NewDecoder(r.Body).Decode(&poi); err != nil {
		http.Error(w, `{"error":"invalid request body"}`, http.StatusBadRequest)
		return
	}

	created, err := h.store.CreatePOI(r.Context(), userID, poi)
	if err != nil {
		http.Error(w, `{"error":"failed to create POI"}`, http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusCreated, map[string]interface{}{"poi": created})
}

func (h *POIHandler) Update(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())
	poiID := chi.URLParam(r, "id")

	var poi model.POI
	if err := json.NewDecoder(r.Body).Decode(&poi); err != nil {
		http.Error(w, `{"error":"invalid request body"}`, http.StatusBadRequest)
		return
	}

	updated, err := h.store.UpdatePOI(r.Context(), userID, poiID, poi)
	if err != nil {
		http.Error(w, `{"error":"failed to update POI"}`, http.StatusInternalServerError)
		return
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"poi": updated})
}

func (h *POIHandler) Delete(w http.ResponseWriter, r *http.Request) {
	userID := GetUserID(r.Context())
	poiID := chi.URLParam(r, "id")

	if err := h.store.DeletePOI(r.Context(), userID, poiID); err != nil {
		http.Error(w, `{"error":"failed to delete POI"}`, http.StatusInternalServerError)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}
