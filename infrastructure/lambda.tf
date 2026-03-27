resource "aws_lambda_function" "api" {
  function_name = "${var.project_name}-api"
  role          = aws_iam_role.lambda.arn
  handler       = "bootstrap"
  runtime       = "provided.al2023"
  architectures = ["arm64"]
  memory_size   = 128
  timeout       = 15

  filename         = "${path.module}/../backend/function.zip"
  source_code_hash = filebase64sha256("${path.module}/../backend/function.zip")

  environment {
    variables = {
      GOOGLE_CLIENT_ID    = var.google_client_id
      GOOGLE_MAPS_API_KEY = var.google_maps_api_key
      JWT_SECRET          = var.jwt_secret
      TABLE_USERS         = aws_dynamodb_table.users.name
      TABLE_POIS          = aws_dynamodb_table.pois.name
      ALLOWED_ORIGIN      = "https://${var.domain_name}"
    }
  }
}
