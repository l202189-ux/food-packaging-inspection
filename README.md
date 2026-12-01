# Food Packaging Inspection

A web application for reporting and reviewing food packaging defects.

Live application: https://main.d2w303wmt2hd9q.amplifyapp.com/

Inspectors submit photographs of packaging defects and track their inspections. Reviewers check pending
inspections and mark them as reviewed.

## Project structure

- `public/`: HTML, CSS, JavaScript and public configuration.
- `infrastructure/`: AWS CloudFormation templates.
- `.github/workflows/checks.yml`: CI checks.
- `amplify.yml`: Hosting build configuration.

## AWS deployment

Region: Asia Pacific (Sydney), `ap-southeast-2`.

| Stack | Template | Resources |
| --- | --- | --- |
| packaging-auth | `infrastructure/authentication.yml` | Cognito, Google sign-in, groups and Lambda trigger |
| packaging-inspections | `infrastructure/inspections.yml` | REST API, Lambda, S3 and DynamoDB |
| packaging-reviews | `infrastructure/reviews.yml` | AppSync and Lambda |

For a new deployment, create the stacks in the order shown. Supply the Google OAuth client ID and
secret to the authentication stack. Use its Cognito outputs when creating the API stacks, and pass
the inspection stack's table and bucket outputs to the review stack.

The existing Google OAuth redirect URI is:

`https://packaging-d2w303wmt2hd9q.auth.ap-southeast-2.amazoncognito.com/oauth2/idpresponse`

Set the public configuration using the stack outputs:

- `public/auth-config.js`: Cognito pool ID, app client ID and login domain.
- `public/inspection-config.js`: REST API URL.
- `public/review-config.js`: GraphQL API URL.

For a different deployment, update the hosted callback and logout URLs, Google redirect URI and
REST API allowed origin. Keep the Google client secret out of the repository.

Amplify automatically builds and deploys pushes to `main`.

## Access

New Google users join the Inspectors group through the Post Confirmation Lambda. To grant review
access, add the user to Reviewers in Cognito and sign in again.

Photographs are stored in a private S3 bucket. The APIs return signed links valid for five minutes.
Refresh the inspection list to renew them. Lambda logs are available in CloudWatch.

## Run locally

```sh
npm ci
mkdir -p public/vendor
cp node_modules/oidc-client-ts/dist/browser/oidc-client-ts.min.js public/vendor/
python -m http.server 8000 --directory public
```

Open http://localhost:8000 to view the interface. Use the live application to test sign-in and API
operations, since the deployed authentication and origin settings are configured for that URL.

## CI checks

HTMLHint, Prettier, Gitleaks, Semgrep and npm audit run on pushes and pull requests.
