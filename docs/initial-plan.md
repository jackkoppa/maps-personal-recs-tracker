# Restaurant Recommendations Tracker - Implementation Plan

> Original plan created 2026-03-27, prior to initial scaffold implementation.

## Context

Build a personal web app to track restaurant recommendations and visits. Two primary users, up to 10 total, with shared recommendation lists. Must deploy to AWS and stay under $3/month **indefinitely** -- this AWS account has **no 12-month free tier trial**, so we rely exclusively on always-free quotas. Google Maps for restaurant search (Yelp deferred). Terraform for infrastructure, local deploy script, no CI/CD.

**Domain:** `recs.jackkoppa.com` -- domain owned on Namecheap. CNAME record on Namecheap points to CloudFront (no Route 53 needed). ACM certificate for SSL (free).
**Secrets:** Lambda environment variables, set via Terraform input variables.

---

## Architecture Summary

| Layer | Technology | Cost (post-trial) |
|-------|-----------|-------------------|
| Frontend | React (Vite) + TypeScript, hosted on CloudFront + S3 | $0 (always-free) |
| Backend | Go on AWS Lambda (arm64, `provided.al2023`) | $0 (always-free: 1M req/mo) |
| API Gateway | HTTP API (not REST - 71% cheaper post-trial) | ~$0.01/mo |
| Database | DynamoDB provisioned (always-free: 25GB, 25 RCU, 25 WCU) | $0 |
| Auth | Google Identity Services -> backend JWT (no Cognito) | $0 |
| DNS | CNAME on Namecheap (no Route 53) | $0 |
| SSL | ACM certificate (always free) | $0 |
| **Total** | | **~$0.01/mo** |

---

## Project Structure

```
maps-personal-recs-tracker/
├── frontend/                  # React + Vite + TypeScript
│   ├── src/
│   │   ├── auth/              # AuthContext, GoogleSignIn, useAuth
│   │   ├── components/
│   │   │   ├── layout/        # AppShell, Header
│   │   │   ├── poi/           # PoiList, PoiCard, PoiMap, PoiDetail, PoiFilters, AddPoiDialog
│   │   │   ├── search/        # SearchBar, SearchResults
│   │   │   └── sharing/       # SharePanel, UserSearch
│   │   ├── hooks/             # usePois, useSearch, useSharing
│   │   ├── api/client.ts      # Fetch wrapper with auth header
│   │   └── types/index.ts
│   └── vite.config.ts
├── backend/                   # Go Lambda
│   ├── cmd/lambda/main.go     # Entry point + Chi router
│   └── internal/
│       ├── auth/google.go     # Google ID token verification
│       ├── handler/           # HTTP handlers (poi, search, user, sharing, middleware)
│       ├── model/model.go     # Domain types
│       ├── store/dynamo.go    # DynamoDB operations
│       └── places/client.go   # Google Places API wrapper
├── infrastructure/            # Terraform
│   ├── main.tf, variables.tf, outputs.tf
│   ├── s3.tf, cloudfront.tf, lambda.tf, apigateway.tf, dynamodb.tf, iam.tf
│   └── terraform.tfvars.example
├── scripts/deploy.sh          # Build + deploy
└── .gitignore
```

---

## Authentication Flow

1. Frontend uses `@react-oauth/google` (Google Identity Services) for sign-in
2. GIS returns an ID token to the frontend
3. Frontend sends ID token to `POST /api/auth/verify`
4. Backend verifies token via `google.golang.org/api/idtoken`, upserts user in DynamoDB
5. Backend issues a session JWT (HMAC-SHA256, 7-day expiry) with user info
6. Frontend stores JWT in memory + localStorage, attaches as `Authorization: Bearer` on all requests
7. On expiry, user re-signs in via GIS (auto sign-in via One Tap for returning users)

No Cognito needed - simpler and free.

---

## DynamoDB Design (2 tables)

### Table: Users

| PK | SK | GSI1PK | GSI1SK | Attributes |
|----|----|----|-----|----|
| `USER#<googleId>` | `PROFILE` | `EMAIL#<email>` | `USER#<googleId>` | email, displayName, pictureUrl, createdAt |
| `USER#<googleId>` | `SHARE#<targetGoogleId>` | `SHARETARGET#<targetGoogleId>` | `USER#<googleId>` | createdAt |

**Access patterns:**
- Get user by ID: `PK = USER#<id>, SK = PROFILE`
- Search user by email: GSI1 `GSI1PK = EMAIL#<email>`
- List who I share with: `PK = USER#<myId>, SK begins_with SHARE#`
- List who shares with me: GSI1 `GSI1PK = SHARETARGET#<myId>`

### Table: PointsOfInterest

| PK | SK | Attributes |
|----|----|------------|
| `USER#<googleId>` | `POI#<ulid>` | googlePlaceId, name, address, lat, lng, status, score, details, createdAt, updatedAt |

**Status values:** `recommended`, `want-to-go`, `visited`
**Score:** 0-10 (nullable)

Provisioned: 5 RCU + 5 WCU per table, 5 RCU + 5 WCU for GSI1 = 15 total of each (under 25 free limit).

---

## API Endpoints

All require `Authorization: Bearer <jwt>` except auth/verify.

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/verify` | Verify Google ID token, return session JWT |
| GET | `/api/pois` | List current user's POIs |
| POST | `/api/pois` | Create a POI |
| PUT | `/api/pois/{id}` | Update a POI |
| DELETE | `/api/pois/{id}` | Delete a POI |
| GET | `/api/search?query=...` | Proxy Google Places Text Search |
| GET | `/api/users/search?email=...` | Search users by email |
| GET | `/api/sharing` | List sharing relationships |
| POST | `/api/sharing` | Add sharing with a user |
| DELETE | `/api/sharing/{userId}` | Remove sharing |
| GET | `/api/sharing/{userId}/pois` | Get a shared user's POIs |

**Router:** `github.com/go-chi/chi/v5` with `github.com/awslabs/aws-lambda-go-api-proxy/httpadapter`

---

## Key Libraries

**Go backend:**
- `github.com/aws/aws-lambda-go` - Lambda handler
- `github.com/awslabs/aws-lambda-go-api-proxy/httpadapter` - Lambda -> net/http adapter
- `github.com/go-chi/chi/v5` - HTTP router
- `github.com/aws/aws-sdk-go-v2/service/dynamodb` - DynamoDB client
- `google.golang.org/api/idtoken` - Google ID token verification
- `cloud.google.com/go/maps/places/apiv1` - Google Places API (New)
- `github.com/golang-jwt/jwt/v5` - Session JWTs
- `github.com/oklog/ulid/v2` - Sortable unique IDs

**React frontend:**
- `@react-oauth/google` - Google Identity Services
- `@vis.gl/react-google-maps` - Google Maps React components (officially recommended by Google)
- `@tanstack/react-query` - Server state / caching
- `react-router-dom` - Client routing
- `tailwindcss` - Styling

---

## Terraform Resources

- **S3**: bucket + bucket policy (CloudFront OAC access)
- **CloudFront**: distribution with 2 origins (S3 default + API Gateway for `/api/*`), custom error response for SPA routing (403/404 -> /index.html), CloudFront function for URL rewriting
- **ACM**: certificate for `recs.jackkoppa.com` (must be in us-east-1 for CloudFront). DNS validation via a CNAME record added manually on Namecheap.
- **Lambda**: function (`provided.al2023`, arm64, 128MB), env vars for API keys and config
- **API Gateway**: HTTP API, `$default` stage, Lambda proxy integration, `ANY /api/{proxy+}` route, CORS config
- **DynamoDB**: 2 tables (Users with GSI1, PointsOfInterest), provisioned capacity
- **IAM**: Lambda execution role with DynamoDB + CloudWatch Logs access, API Gateway invoke permission

**No Route 53** -- DNS managed on Namecheap. After first `terraform apply`, user manually adds:
1. ACM validation CNAME record on Namecheap (one-time, for SSL cert)
2. CNAME: `recs.jackkoppa.com` -> CloudFront distribution domain name

State: local `terraform.tfstate` (add to .gitignore). No S3 backend needed for a personal project.

---

## Deploy Script (`scripts/deploy.sh`)

1. Build frontend: `cd frontend && pnpm install --frozen-lockfile && pnpm run build`
2. Build Go binary: `GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -tags lambda.norpc -o bootstrap cmd/lambda/main.go` + zip
3. `terraform init` + `terraform apply -auto-approve`
4. `aws s3 sync frontend/dist/ s3://<bucket>/ --delete`
5. `aws lambda update-function-code --function-name <name> --zip-file fileb://backend/function.zip`
6. `aws cloudfront create-invalidation --distribution-id <id> --paths "/*"`

---

## Implementation Phases

### Phase 1: Infrastructure + Auth
- Init Vite + React + TypeScript frontend
- Init Go module with Lambda hello-world handler
- Write all Terraform (S3, CloudFront, Lambda, API Gateway, DynamoDB, IAM)
- Write deploy.sh, deploy, verify hello-world works end-to-end
- Implement Google Sign-In (frontend) + token verification (backend) + session JWT + auth middleware

### Phase 2: Core CRUD
- DynamoDB store layer for Users and POIs tables
- POI CRUD handlers (GET/POST/PUT/DELETE)
- Frontend: PoiList, PoiCard, PoiFilters, AddPoiDialog, PoiDetail
- TanStack Query hooks for POI CRUD
- *Outcome: users can sign in, manually add/edit/delete restaurants, filter by status*

### Phase 3: Google Places Search
- Places API proxy handler using Go SDK
- Frontend: SearchBar, SearchResults
- Connect search results -> AddPoiDialog (pre-fill place data)
- *Outcome: users can search for real restaurants and save them*

### Phase 4: Map View
- Add `@vis.gl/react-google-maps` with Map, AdvancedMarker, InfoWindow
- View toggle (list/map) in main view
- *Outcome: users can visualize their restaurants on a map*

### Phase 5: Sharing
- DynamoDB sharing operations (SHARE# items + GSI1 reverse lookup)
- Sharing API handlers
- Frontend: UserSearch, SharePanel, shared user POI views
- *Outcome: users can share recommendation lists with each other*

### Phase 6: Polish
- Error handling, loading states, empty states
- Mobile responsiveness
- Input validation

---

## Verification Plan

1. **Deploy smoke test**: Run `deploy.sh`, verify CloudFront serves React app and `/api/health` returns 200
2. **Auth flow**: Sign in with Google, verify JWT is issued, verify protected routes reject unauthenticated requests
3. **CRUD**: Create, read, update, delete a POI; verify DynamoDB persistence across page reloads
4. **Search**: Search for a restaurant, verify Places API results appear, save one as a POI
5. **Map view**: Toggle to map, verify markers appear at correct locations
6. **Sharing**: Create a second user, share recommendations, verify shared POIs are visible
7. **Cost**: Check AWS Cost Explorer after 1 week of usage to confirm negligible costs

---

## Notes

- **No 12-month free tier**: HTTP API Gateway has no always-free quota, but at ~$1/million requests, cost for 2-10 users is essentially $0.01/mo or less
- **CloudFront always-free**: 1TB transfer + 10M requests/month -- more than enough
- **Lambda always-free**: 1M requests + 400K GB-seconds/month -- more than enough
- **DynamoDB always-free**: 25GB + 25 RCU/WCU -- more than enough (shared across entire account)
- **Google Maps Places API**: 5,000 free requests/month at Pro tier (includes ratings, hours). Sufficient for personal use. Maps JS API has $200/mo free credit (~28K map loads)
- **ACM certificates**: Always free
