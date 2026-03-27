#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "=== Building frontend ==="
cd "$ROOT_DIR/frontend"
pnpm install --frozen-lockfile
pnpm run build

echo ""
echo "=== Building Go Lambda binary ==="
cd "$ROOT_DIR/backend"
GOOS=linux GOARCH=arm64 CGO_ENABLED=0 go build -tags lambda.norpc -o bootstrap cmd/lambda/main.go
zip -j function.zip bootstrap
rm bootstrap

echo ""
echo "=== Applying Terraform ==="
cd "$ROOT_DIR/infrastructure"
terraform init -input=false
terraform apply -auto-approve

# Read outputs
S3_BUCKET=$(terraform output -raw s3_bucket_name)
CF_DIST_ID=$(terraform output -raw cloudfront_distribution_id)
LAMBDA_NAME=$(terraform output -raw lambda_function_name)

echo ""
echo "=== Uploading frontend to S3 ==="
aws s3 sync "$ROOT_DIR/frontend/dist/" "s3://$S3_BUCKET/" --delete

echo ""
echo "=== Updating Lambda function code ==="
aws lambda update-function-code \
  --function-name "$LAMBDA_NAME" \
  --zip-file "fileb://$ROOT_DIR/backend/function.zip" \
  --no-cli-pager

echo ""
echo "=== Invalidating CloudFront cache ==="
aws cloudfront create-invalidation \
  --distribution-id "$CF_DIST_ID" \
  --paths "/*" \
  --no-cli-pager

echo ""
echo "=== Deploy complete! ==="
echo "CloudFront domain: $(terraform output -raw cloudfront_domain_name)"
echo ""
echo "If this is your first deploy, add these DNS records on Namecheap:"
echo "1. ACM validation CNAME (see terraform output acm_certificate_validation)"
echo "2. CNAME: recs.jackkoppa.com -> $(terraform output -raw cloudfront_domain_name)"
