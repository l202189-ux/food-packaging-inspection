# Food Packaging Inspection

The packaging defect guide describes the evidence to photograph for four common packaging defects.

## Run locally

Run the following commands from the repository root to prepare the sign-in library:

```sh
npm ci
mkdir -p public/vendor
cp node_modules/oidc-client-ts/dist/browser/oidc-client-ts.min.js public/vendor/
```

Then run `python -m http.server 8000 --directory public` and open
`http://localhost:8000`.

## Deployment

Connect the repository's `main` branch to AWS Amplify Hosting and enable automatic builds.
Amplify reads `amplify.yml` and publishes the contents of `public`.

## Checks

GitHub Actions runs HTMLHint, Prettier, Gitleaks, Semgrep and npm audit on pushes and pull requests.

## Google sign-in

Deploy `infrastructure/authentication.yml` with AWS CloudFormation in Asia Pacific (Sydney).
Use a Google OAuth web client with this authorized redirect URI:

`https://packaging-d2w303wmt2hd9q.auth.ap-southeast-2.amazoncognito.com/oauth2/idpresponse`

Enter the Google client ID and secret as stack parameters. Copy the public UserPoolId and WebClientId outputs
into `public/auth-config.js`. New Google users join Inspectors on first sign-in. To give a second account
review access, add its signed-in user to Reviewers in Cognito and sign in again.
