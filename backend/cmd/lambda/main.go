package main

import (
	"context"
	"log"
	"net/http"
	"os"

	"github.com/aws/aws-lambda-go/lambda"
	"github.com/awslabs/aws-lambda-go-api-proxy/httpadapter"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/go-chi/chi/v5"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/auth"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/handler"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/places"
	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/store"
)

func main() {
	googleClientID := os.Getenv("GOOGLE_CLIENT_ID")
	googleMapsAPIKey := os.Getenv("GOOGLE_MAPS_API_KEY")
	jwtSecret := os.Getenv("JWT_SECRET")
	userTable := os.Getenv("TABLE_USERS")
	poiTable := os.Getenv("TABLE_POIS")
	allowedOrigin := os.Getenv("ALLOWED_ORIGIN")

	if allowedOrigin == "" {
		allowedOrigin = "*"
	}

	cfg, err := awsconfig.LoadDefaultConfig(context.Background())
	if err != nil {
		log.Fatalf("unable to load AWS config: %v", err)
	}

	dynamoClient := dynamodb.NewFromConfig(cfg)
	s := store.New(dynamoClient, userTable, poiTable)
	a := auth.New(googleClientID, jwtSecret)
	p := places.New(googleMapsAPIKey)

	authHandler := handler.NewAuthHandler(a, s)
	poiHandler := handler.NewPOIHandler(s)
	searchHandler := handler.NewSearchHandler(p)
	userHandler := handler.NewUserHandler(s)
	sharingHandler := handler.NewSharingHandler(s)

	r := chi.NewRouter()
	r.Use(handler.CORSMiddleware(allowedOrigin))

	// Public routes
	r.Post("/api/auth/verify", authHandler.Verify)

	// Health check
	r.Get("/api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Write([]byte(`{"status":"ok"}`))
	})

	// Protected routes
	r.Group(func(r chi.Router) {
		r.Use(handler.AuthMiddleware(a))

		r.Get("/api/pois", poiHandler.List)
		r.Post("/api/pois", poiHandler.Create)
		r.Put("/api/pois/{id}", poiHandler.Update)
		r.Delete("/api/pois/{id}", poiHandler.Delete)

		r.Get("/api/search", searchHandler.Search)

		r.Get("/api/users/search", userHandler.SearchByEmail)

		r.Get("/api/sharing", sharingHandler.List)
		r.Post("/api/sharing", sharingHandler.Add)
		r.Delete("/api/sharing/{userId}", sharingHandler.Remove)
		r.Get("/api/sharing/{userId}/pois", sharingHandler.ListSharedPOIs)
	})

	lambda.Start(httpadapter.NewV2(r).ProxyWithContext)
}
