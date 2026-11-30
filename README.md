# Food Packaging Inspection

The packaging defect guide describes the evidence to photograph for four common packaging defects.

## Run locally

From the repository root, run `python -m http.server 8000 --directory public` and open
`http://localhost:8000`.

## Deployment

Connect the repository's `main` branch to AWS Amplify Hosting and enable automatic builds.
Amplify reads `amplify.yml` and publishes the contents of `public`.

## Checks

GitHub Actions runs HTMLHint, Prettier, Gitleaks, Semgrep and npm audit on pushes and pull requests.
