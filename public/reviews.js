const reviewArea = document.getElementById("review-area");
const reviewStatus = document.getElementById("review-status");
const reviewList = document.getElementById("review-list");
const refreshReviews = document.getElementById("refresh-reviews");
const moreReviews = document.getElementById("more-reviews");
let reviewToken = "";
let reviewCursor = "";
let reviewBusy = false;

function closeReviews() {
  reviewToken = "";
  reviewCursor = "";
  reviewBusy = false;
  reviewArea.hidden = true;
  moreReviews.hidden = true;
  reviewList.replaceChildren();
  reviewStatus.textContent = "";
}

function openReviews(token) {
  closeReviews();
  reviewToken = token;
  reviewArea.hidden = false;
  if (!reviewSettings.apiUrl) {
    reviewStatus.textContent = "The review API is not connected yet.";
    refreshReviews.disabled = true;
    return;
  }
  loadReviews(true);
}

async function reviewRequest(token, query, variables) {
  const response = await fetch(reviewSettings.apiUrl, {
    method: "POST",
    headers: { Authorization: token, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("Reviewer access required.");
  }
  const result = await response.json();
  if (!response.ok || result.errors) {
    throw new Error(result.errors?.[0]?.message || "The review request failed.");
  }
  return result.data;
}

function setReviewBusy(busy) {
  reviewBusy = busy;
  refreshReviews.disabled = busy;
  moreReviews.disabled = busy;
  for (const button of reviewList.querySelectorAll("button")) {
    button.disabled = busy || button.dataset.photoReady !== "yes";
  }
}

function displayReview(record) {
  const article = document.createElement("article");
  article.className = "inspection-record";
  const title = document.createElement("h3");
  title.textContent = record.productName;
  const details = document.createElement("p");
  details.textContent = record.defect + " | " + record.status;
  const date = document.createElement("p");
  date.textContent = new Date(record.createdAt).toLocaleString();
  const image = document.createElement("img");
  image.alt = "Photograph of " + record.productName;
  image.referrerPolicy = "no-referrer";
  image.onload = () => {
    button.dataset.photoReady = "yes";
    button.disabled = reviewBusy;
  };
  image.onerror = () => {
    image.alt = "Photograph unavailable. Refresh to renew the photo link.";
    button.dataset.photoReady = "no";
    button.disabled = true;
  };
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "Mark as reviewed";
  button.disabled = true;
  image.src = record.photoUrl;
  button.onclick = () => markReviewed(record);
  article.append(title, details, date, image, button);
  reviewList.append(article);
}

async function loadReviews(reset) {
  const token = reviewToken;
  if (!token || reviewBusy || !reviewSettings.apiUrl) return;
  setReviewBusy(true);
  reviewStatus.textContent = "Loading pending inspections...";
  try {
    const result = await reviewRequest(
      token,
      `query Pending($cursor: String) {
        pendingInspections(cursor: $cursor) {
          records { owner inspectionId productName defect createdAt status photoUrl }
          nextCursor
        }
      }`,
      { cursor: reset ? null : reviewCursor },
    );
    if (token !== reviewToken) return;
    if (reset) reviewList.replaceChildren();
    for (const record of result.pendingInspections.records) displayReview(record);
    reviewCursor = result.pendingInspections.nextCursor || "";
    moreReviews.hidden = !reviewCursor;
    if (reviewList.childElementCount) {
      reviewStatus.textContent = "";
    } else {
      reviewStatus.textContent = reviewCursor
        ? "No pending inspections on this page. Load more to continue."
        : "No pending inspections.";
    }
  } catch (error) {
    if (token === reviewToken) reviewStatus.textContent = error.message;
  } finally {
    if (token === reviewToken) setReviewBusy(false);
  }
}

async function markReviewed(record) {
  const token = reviewToken;
  if (!token || reviewBusy) return;
  if (!window.confirm("Mark this inspection as reviewed?")) return;
  setReviewBusy(true);
  let saved = false;
  try {
    await reviewRequest(
      token,
      `mutation Review($owner: ID!, $inspectionId: ID!) {
        markReviewed(owner: $owner, inspectionId: $inspectionId) { inspectionId status }
      }`,
      { owner: record.owner, inspectionId: record.inspectionId },
    );
    if (token !== reviewToken) return;
    saved = true;
  } catch (error) {
    if (token === reviewToken) reviewStatus.textContent = error.message;
  } finally {
    if (token === reviewToken) setReviewBusy(false);
  }
  if (saved && token === reviewToken) {
    reviewList.replaceChildren();
    await loadReviews(true);
    if (inspectionToken) await loadInspections(true);
  }
}

refreshReviews.onclick = () => loadReviews(true);
moreReviews.onclick = () => loadReviews(false);
