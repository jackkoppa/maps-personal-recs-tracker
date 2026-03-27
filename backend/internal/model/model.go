package model

import "time"

type Status string

const (
	StatusRecommended Status = "recommended"
	StatusWantToGo    Status = "want-to-go"
	StatusVisited     Status = "visited"
)

type User struct {
	GoogleID    string    `json:"googleId" dynamodbav:"googleId"`
	Email       string    `json:"email" dynamodbav:"email"`
	DisplayName string    `json:"displayName" dynamodbav:"displayName"`
	PictureURL  string    `json:"pictureUrl" dynamodbav:"pictureUrl"`
	CreatedAt   time.Time `json:"createdAt" dynamodbav:"createdAt"`
}

type POI struct {
	ID            string    `json:"id" dynamodbav:"id"`
	UserID        string    `json:"userId" dynamodbav:"userId"`
	GooglePlaceID string    `json:"googlePlaceId" dynamodbav:"googlePlaceId"`
	Name          string    `json:"name" dynamodbav:"name"`
	Address       string    `json:"address" dynamodbav:"address"`
	Lat           float64   `json:"lat" dynamodbav:"lat"`
	Lng           float64   `json:"lng" dynamodbav:"lng"`
	Status        Status    `json:"status" dynamodbav:"status"`
	Score         *int      `json:"score" dynamodbav:"score"`
	Details       string    `json:"details" dynamodbav:"details"`
	CreatedAt     time.Time `json:"createdAt" dynamodbav:"createdAt"`
	UpdatedAt     time.Time `json:"updatedAt" dynamodbav:"updatedAt"`
}

type ShareRelationship struct {
	SourceUserID string    `json:"sourceUserId"`
	TargetUserID string    `json:"targetUserId"`
	CreatedAt    time.Time `json:"createdAt"`
}
