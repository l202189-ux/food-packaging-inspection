const account = document.getElementById("account");
const signIn = document.getElementById("sign-in");
const signOut = document.getElementById("sign-out");
const statusText = document.getElementById("account-status");

async function showAccount() {
  if (!authSettings.userPoolId || !authSettings.clientId) return;

  account.hidden = false;
  const home = window.location.origin + "/";
  const manager = new oidc.UserManager({
    authority: "https://cognito-idp.ap-southeast-2.amazonaws.com/" + authSettings.userPoolId,
    client_id: authSettings.clientId,
    redirect_uri: home,
    response_type: "code",
    scope: "openid email",
    automaticSilentRenew: false,
    userStore: new oidc.WebStorageStateStore({ store: window.sessionStorage }),
  });

  function showSignedOut(message) {
    closeInspections();
    closeReviews();
    statusText.textContent = message;
    signIn.hidden = false;
    signOut.hidden = true;
  }

  signIn.onclick = async function () {
    signIn.disabled = true;
    try {
      await manager.signinRedirect({ extraQueryParams: { identity_provider: "Google" } });
    } catch {
      signIn.disabled = false;
      showSignedOut("Google sign-in could not start. Please try again.");
    }
  };

  signOut.onclick = async function () {
    closeInspections();
    closeReviews();
    await manager.removeUser();
    const logout = new URL("/logout", authSettings.domain);
    logout.searchParams.set("client_id", authSettings.clientId);
    logout.searchParams.set("logout_uri", home);
    window.location.assign(logout.href);
  };

  manager.events.addAccessTokenExpired(async function () {
    await manager.removeUser();
    showSignedOut("Your session has expired. Sign in again.");
  });

  try {
    const query = new URLSearchParams(window.location.search);
    if (query.has("code") || query.has("error")) {
      try {
        await manager.signinRedirectCallback();
      } finally {
        window.history.replaceState(null, "", home);
      }
    }
    const user = await manager.getUser();
    if (!user || user.expired) {
      await manager.removeUser();
      showSignedOut("");
      return;
    }
    const groups = user.profile["cognito:groups"] || [];
    const roles = groups.filter((group) => group === "Inspectors" || group === "Reviewers");
    statusText.textContent =
      "Signed in as " + user.profile.email + ". Groups: " + (roles.join(", ") || "none");
    signOut.hidden = false;
    if (roles.includes("Inspectors")) openInspections(user.id_token);
    if (roles.includes("Reviewers")) openReviews(user.id_token);
  } catch {
    await manager.removeUser();
    showSignedOut("Sign-in did not finish. Please try again.");
  }
}

showAccount();
