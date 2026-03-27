package store

import (
	"context"
	"fmt"
	"math/rand"
	"time"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/feature/dynamodb/attributevalue"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb/types"
	"github.com/oklog/ulid/v2"

	"github.com/jackkoppa/maps-personal-recs-tracker/backend/internal/model"
)

type Store struct {
	client    *dynamodb.Client
	userTable string
	poiTable  string
}

func New(client *dynamodb.Client, userTable, poiTable string) *Store {
	return &Store{
		client:    client,
		userTable: userTable,
		poiTable:  poiTable,
	}
}

// UpsertUser creates or updates a user profile.
func (s *Store) UpsertUser(ctx context.Context, user model.User) error {
	now := time.Now().UTC()
	_, err := s.client.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: &s.userTable,
		Item: map[string]types.AttributeValue{
			"PK":          &types.AttributeValueMemberS{Value: "USER#" + user.GoogleID},
			"SK":          &types.AttributeValueMemberS{Value: "PROFILE"},
			"GSI1PK":      &types.AttributeValueMemberS{Value: "EMAIL#" + user.Email},
			"GSI1SK":      &types.AttributeValueMemberS{Value: "USER#" + user.GoogleID},
			"email":       &types.AttributeValueMemberS{Value: user.Email},
			"displayName": &types.AttributeValueMemberS{Value: user.DisplayName},
			"pictureUrl":  &types.AttributeValueMemberS{Value: user.PictureURL},
			"createdAt":   &types.AttributeValueMemberS{Value: now.Format(time.RFC3339)},
		},
	})
	return err
}

// GetUser retrieves a user by Google ID.
func (s *Store) GetUser(ctx context.Context, googleID string) (*model.User, error) {
	result, err := s.client.GetItem(ctx, &dynamodb.GetItemInput{
		TableName: &s.userTable,
		Key: map[string]types.AttributeValue{
			"PK": &types.AttributeValueMemberS{Value: "USER#" + googleID},
			"SK": &types.AttributeValueMemberS{Value: "PROFILE"},
		},
	})
	if err != nil {
		return nil, err
	}
	if result.Item == nil {
		return nil, nil
	}
	return itemToUser(result.Item)
}

// SearchUserByEmail finds a user by exact email match.
func (s *Store) SearchUserByEmail(ctx context.Context, email string) (*model.User, error) {
	result, err := s.client.Query(ctx, &dynamodb.QueryInput{
		TableName:              &s.userTable,
		IndexName:              aws.String("GSI1"),
		KeyConditionExpression: aws.String("GSI1PK = :pk"),
		ExpressionAttributeValues: map[string]types.AttributeValue{
			":pk": &types.AttributeValueMemberS{Value: "EMAIL#" + email},
		},
	})
	if err != nil {
		return nil, err
	}
	if len(result.Items) == 0 {
		return nil, nil
	}
	return itemToUser(result.Items[0])
}

// CreatePOI creates a new point of interest.
func (s *Store) CreatePOI(ctx context.Context, userID string, poi model.POI) (*model.POI, error) {
	now := time.Now().UTC()
	poi.ID = ulid.MustNew(ulid.Timestamp(now), ulid.Monotonic(rand.New(rand.NewSource(now.UnixNano())), 0)).String()
	poi.UserID = userID
	poi.CreatedAt = now
	poi.UpdatedAt = now

	item, err := attributevalue.MarshalMap(poi)
	if err != nil {
		return nil, fmt.Errorf("marshal POI: %w", err)
	}
	item["PK"] = &types.AttributeValueMemberS{Value: "USER#" + userID}
	item["SK"] = &types.AttributeValueMemberS{Value: "POI#" + poi.ID}

	_, err = s.client.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: &s.poiTable,
		Item:      item,
	})
	if err != nil {
		return nil, err
	}
	return &poi, nil
}

// ListPOIs returns all POIs for a user.
func (s *Store) ListPOIs(ctx context.Context, userID string) ([]model.POI, error) {
	result, err := s.client.Query(ctx, &dynamodb.QueryInput{
		TableName:              &s.poiTable,
		KeyConditionExpression: aws.String("PK = :pk"),
		ExpressionAttributeValues: map[string]types.AttributeValue{
			":pk": &types.AttributeValueMemberS{Value: "USER#" + userID},
		},
	})
	if err != nil {
		return nil, err
	}

	pois := make([]model.POI, 0, len(result.Items))
	for _, item := range result.Items {
		var poi model.POI
		if err := attributevalue.UnmarshalMap(item, &poi); err != nil {
			return nil, fmt.Errorf("unmarshal POI: %w", err)
		}
		pois = append(pois, poi)
	}
	return pois, nil
}

// GetPOI retrieves a single POI.
func (s *Store) GetPOI(ctx context.Context, userID, poiID string) (*model.POI, error) {
	result, err := s.client.GetItem(ctx, &dynamodb.GetItemInput{
		TableName: &s.poiTable,
		Key: map[string]types.AttributeValue{
			"PK": &types.AttributeValueMemberS{Value: "USER#" + userID},
			"SK": &types.AttributeValueMemberS{Value: "POI#" + poiID},
		},
	})
	if err != nil {
		return nil, err
	}
	if result.Item == nil {
		return nil, nil
	}
	var poi model.POI
	if err := attributevalue.UnmarshalMap(result.Item, &poi); err != nil {
		return nil, err
	}
	return &poi, nil
}

// UpdatePOI updates an existing POI.
func (s *Store) UpdatePOI(ctx context.Context, userID, poiID string, poi model.POI) (*model.POI, error) {
	existing, err := s.GetPOI(ctx, userID, poiID)
	if err != nil {
		return nil, err
	}
	if existing == nil {
		return nil, fmt.Errorf("POI not found")
	}

	now := time.Now().UTC()
	poi.ID = poiID
	poi.UserID = userID
	poi.CreatedAt = existing.CreatedAt
	poi.UpdatedAt = now

	item, err := attributevalue.MarshalMap(poi)
	if err != nil {
		return nil, fmt.Errorf("marshal POI: %w", err)
	}
	item["PK"] = &types.AttributeValueMemberS{Value: "USER#" + userID}
	item["SK"] = &types.AttributeValueMemberS{Value: "POI#" + poiID}

	_, err = s.client.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: &s.poiTable,
		Item:      item,
	})
	if err != nil {
		return nil, err
	}
	return &poi, nil
}

// DeletePOI deletes a POI.
func (s *Store) DeletePOI(ctx context.Context, userID, poiID string) error {
	_, err := s.client.DeleteItem(ctx, &dynamodb.DeleteItemInput{
		TableName: &s.poiTable,
		Key: map[string]types.AttributeValue{
			"PK": &types.AttributeValueMemberS{Value: "USER#" + userID},
			"SK": &types.AttributeValueMemberS{Value: "POI#" + poiID},
		},
	})
	return err
}

// AddShare creates a sharing relationship.
func (s *Store) AddShare(ctx context.Context, sourceUserID, targetUserID string) error {
	now := time.Now().UTC()
	_, err := s.client.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: &s.userTable,
		Item: map[string]types.AttributeValue{
			"PK":        &types.AttributeValueMemberS{Value: "USER#" + sourceUserID},
			"SK":        &types.AttributeValueMemberS{Value: "SHARE#" + targetUserID},
			"GSI1PK":    &types.AttributeValueMemberS{Value: "SHARETARGET#" + targetUserID},
			"GSI1SK":    &types.AttributeValueMemberS{Value: "USER#" + sourceUserID},
			"createdAt": &types.AttributeValueMemberS{Value: now.Format(time.RFC3339)},
		},
	})
	return err
}

// RemoveShare deletes a sharing relationship.
func (s *Store) RemoveShare(ctx context.Context, sourceUserID, targetUserID string) error {
	_, err := s.client.DeleteItem(ctx, &dynamodb.DeleteItemInput{
		TableName: &s.userTable,
		Key: map[string]types.AttributeValue{
			"PK": &types.AttributeValueMemberS{Value: "USER#" + sourceUserID},
			"SK": &types.AttributeValueMemberS{Value: "SHARE#" + targetUserID},
		},
	})
	return err
}

// ListSharedWith returns users that the source user shares with.
func (s *Store) ListSharedWith(ctx context.Context, sourceUserID string) ([]model.User, error) {
	result, err := s.client.Query(ctx, &dynamodb.QueryInput{
		TableName:              &s.userTable,
		KeyConditionExpression: aws.String("PK = :pk AND begins_with(SK, :prefix)"),
		ExpressionAttributeValues: map[string]types.AttributeValue{
			":pk":     &types.AttributeValueMemberS{Value: "USER#" + sourceUserID},
			":prefix": &types.AttributeValueMemberS{Value: "SHARE#"},
		},
	})
	if err != nil {
		return nil, err
	}

	users := make([]model.User, 0, len(result.Items))
	for _, item := range result.Items {
		// Extract target user ID from SK
		sk := item["SK"].(*types.AttributeValueMemberS).Value
		targetID := sk[len("SHARE#"):]
		user, err := s.GetUser(ctx, targetID)
		if err != nil {
			return nil, err
		}
		if user != nil {
			users = append(users, *user)
		}
	}
	return users, nil
}

// ListSharedBy returns users who share with the target user.
func (s *Store) ListSharedBy(ctx context.Context, targetUserID string) ([]model.User, error) {
	result, err := s.client.Query(ctx, &dynamodb.QueryInput{
		TableName:              &s.userTable,
		IndexName:              aws.String("GSI1"),
		KeyConditionExpression: aws.String("GSI1PK = :pk"),
		ExpressionAttributeValues: map[string]types.AttributeValue{
			":pk": &types.AttributeValueMemberS{Value: "SHARETARGET#" + targetUserID},
		},
	})
	if err != nil {
		return nil, err
	}

	users := make([]model.User, 0, len(result.Items))
	for _, item := range result.Items {
		sourceID := item["GSI1SK"].(*types.AttributeValueMemberS).Value
		sourceID = sourceID[len("USER#"):]
		user, err := s.GetUser(ctx, sourceID)
		if err != nil {
			return nil, err
		}
		if user != nil {
			users = append(users, *user)
		}
	}
	return users, nil
}

// HasShareAccess checks if sourceUserID has shared with the requesting user.
func (s *Store) HasShareAccess(ctx context.Context, ownerUserID, requesterUserID string) (bool, error) {
	result, err := s.client.GetItem(ctx, &dynamodb.GetItemInput{
		TableName: &s.userTable,
		Key: map[string]types.AttributeValue{
			"PK": &types.AttributeValueMemberS{Value: "USER#" + ownerUserID},
			"SK": &types.AttributeValueMemberS{Value: "SHARE#" + requesterUserID},
		},
	})
	if err != nil {
		return false, err
	}
	return result.Item != nil, nil
}

func itemToUser(item map[string]types.AttributeValue) (*model.User, error) {
	email := ""
	if v, ok := item["email"].(*types.AttributeValueMemberS); ok {
		email = v.Value
	}
	displayName := ""
	if v, ok := item["displayName"].(*types.AttributeValueMemberS); ok {
		displayName = v.Value
	}
	pictureURL := ""
	if v, ok := item["pictureUrl"].(*types.AttributeValueMemberS); ok {
		pictureURL = v.Value
	}
	googleID := ""
	if v, ok := item["PK"].(*types.AttributeValueMemberS); ok {
		googleID = v.Value[len("USER#"):]
	}
	createdAt := time.Time{}
	if v, ok := item["createdAt"].(*types.AttributeValueMemberS); ok {
		createdAt, _ = time.Parse(time.RFC3339, v.Value)
	}

	return &model.User{
		GoogleID:    googleID,
		Email:       email,
		DisplayName: displayName,
		PictureURL:  pictureURL,
		CreatedAt:   createdAt,
	}, nil
}
