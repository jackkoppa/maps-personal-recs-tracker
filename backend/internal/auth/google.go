package auth

import (
	"context"
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"google.golang.org/api/idtoken"
)

type GoogleUser struct {
	GoogleID    string
	Email       string
	DisplayName string
	PictureURL  string
}

type Auth struct {
	googleClientID string
	jwtSecret      []byte
}

func New(googleClientID, jwtSecret string) *Auth {
	return &Auth{
		googleClientID: googleClientID,
		jwtSecret:      []byte(jwtSecret),
	}
}

// VerifyGoogleIDToken validates a Google ID token and extracts user info.
func (a *Auth) VerifyGoogleIDToken(ctx context.Context, idToken string) (*GoogleUser, error) {
	payload, err := idtoken.Validate(ctx, idToken, a.googleClientID)
	if err != nil {
		return nil, fmt.Errorf("invalid ID token: %w", err)
	}

	email, _ := payload.Claims["email"].(string)
	name, _ := payload.Claims["name"].(string)
	picture, _ := payload.Claims["picture"].(string)

	return &GoogleUser{
		GoogleID:    payload.Subject,
		Email:       email,
		DisplayName: name,
		PictureURL:  picture,
	}, nil
}

// IssueSessionToken creates a signed JWT for the session.
func (a *Auth) IssueSessionToken(user *GoogleUser) (string, error) {
	claims := jwt.MapClaims{
		"sub":     user.GoogleID,
		"email":   user.Email,
		"name":    user.DisplayName,
		"picture": user.PictureURL,
		"exp":     time.Now().Add(7 * 24 * time.Hour).Unix(),
		"iat":     time.Now().Unix(),
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(a.jwtSecret)
}

// ValidateSessionToken parses and validates a session JWT.
func (a *Auth) ValidateSessionToken(tokenString string) (jwt.MapClaims, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
		if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
			return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
		}
		return a.jwtSecret, nil
	})
	if err != nil {
		return nil, err
	}
	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok || !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}
	return claims, nil
}
