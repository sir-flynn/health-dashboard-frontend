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
SITE="s3://${BUCKET}"
# Only names in assets/ change with their content, so only those may be kept for good.
aws s3 sync --region "${REGION:-eu-west-1}" dist/assets/ "${SITE}/assets/" --cache-control "public,max-age=31536000,immutable"
aws s3 cp --region "${REGION:-eu-west-1}" dist/ "${SITE}/" --recursive --exclude "assets/*" --cache-control "no-cache"
aws s3 sync --region "${REGION:-eu-west-1}" dist/ "${SITE}/" --delete --size-only # Clears out the last version.
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*" >/dev/null
echo "Uploaded to ${SITE} and invalidated ${DIST}"
