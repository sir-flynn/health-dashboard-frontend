#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ -s "${HOME}/.config/health-dashboard/settings.env" ]]; then
  # shellcheck source=/dev/null
  source "${HOME}/.config/health-dashboard/settings.env"
fi
npm run build
STACK="$(aws cloudformation describe-stacks --region "${REGION:-eu-west-1}" --stack-name health-dashboard --output json)"
BUCKET="$(python3 -c 'import json,sys; s=json.load(sys.stdin)["Stacks"][0]["Outputs"]; print(next(o["OutputValue"] for o in s if o["OutputKey"]=="SiteBucketName"))' <<<"$STACK")"
DIST="$(python3 -c 'import json,sys; s=json.load(sys.stdin)["Stacks"][0]["Outputs"]; print(next(o["OutputValue"] for o in s if o["OutputKey"]=="DistributionId"))' <<<"$STACK")"
aws s3 sync --region "${REGION:-eu-west-1}" dist/ "s3://${BUCKET}/" --delete --exclude index.html --cache-control "public,max-age=31536000,immutable"
aws s3 cp --region "${REGION:-eu-west-1}" dist/index.html "s3://${BUCKET}/index.html" --cache-control "no-cache"
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*" >/dev/null
echo "Uploaded to s3://${BUCKET} and invalidated ${DIST}"
