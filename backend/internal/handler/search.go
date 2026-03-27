package handler

import (
	"net/http"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/places"
)

type SearchHandler struct {
	places *places.Client
}

func NewSearchHandler(p *places.Client) *SearchHandler {
	return &SearchHandler{places: p}
}

func (h *SearchHandler) Search(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query().Get("query")
	if query == "" {
		http.Error(w, `{"error":"query parameter is required"}`, http.StatusBadRequest)
		return
	}

	location := r.URL.Query().Get("location")

	results, err := h.places.TextSearch(r.Context(), query, location)
	if err != nil {
		http.Error(w, `{"error":"search failed"}`, http.StatusInternalServerError)
		return
	}

	// Write raw JSON from Places API directly
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(results)
}
