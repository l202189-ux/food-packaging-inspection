const navigation = document.getElementById("navigation");
const navButtons = navigation.querySelectorAll("button");
const accountBar = document.getElementById("account-bar");
const views = {
  new: document.getElementById("new-view"),
  history: document.getElementById("history-view"),
  review: document.getElementById("review-view"),
};

function selectView(name) {
  for (const key in views) {
    views[key].hidden = key !== name;
  }
  for (const button of navButtons) {
    if (button.dataset.view === name) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
}

function showWorkspace(email, roles) {
  account.hidden = true;
  accountBar.hidden = false;
  const roleNames = roles.map((role) => (role === "Inspectors" ? "Inspector" : "Reviewer"));
  document.getElementById("signed-in-status").textContent =
    "Signed in as " +
    email +
    " | " +
    (roleNames.length > 1 ? "Roles: " : "Role: ") +
    (roleNames.join(", ") || "none");
  for (const button of navButtons) {
    const role = button.dataset.view === "review" ? "Reviewers" : "Inspectors";
    button.hidden = !roles.includes(role);
  }
  navigation.hidden = !roles.length;
  selectView(roles.includes("Inspectors") ? "new" : roles.includes("Reviewers") ? "review" : "");
}

function hideWorkspace() {
  navigation.hidden = true;
  accountBar.hidden = true;
  document.getElementById("signed-in-status").textContent = "";
  selectView("");
  account.hidden = false;
}

for (const button of navButtons) {
  button.onclick = () => {
    if (button.hidden) return;
    selectView(button.dataset.view);
    if (button.dataset.view === "history" && inspectionToken && !refreshInspections.disabled) {
      loadInspections(true);
    }
    if (button.dataset.view === "review" && reviewToken) loadReviews(true);
  };
}
