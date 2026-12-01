const inspectionArea = document.getElementById("inspection-area");
const inspectionForm = document.getElementById("inspection-form");
const inspectionStatus = document.getElementById("inspection-status");
const historyArea = document.getElementById("history-area");
const historyStatus = document.getElementById("history-status");
const inspectionList = document.getElementById("inspection-list");
const submitInspection = document.getElementById("submit-inspection");
const refreshInspections = document.getElementById("refresh-inspections");
const moreInspections = document.getElementById("more-inspections");
let inspectionToken = "";
let nextInspection = "";

function closeInspections() {
  inspectionToken = "";
  nextInspection = "";
  inspectionArea.hidden = true;
  inspectionForm.hidden = true;
  historyArea.hidden = true;
  moreInspections.hidden = true;
  inspectionList.replaceChildren();
  inspectionForm.reset();
  inspectionStatus.textContent = "";
  historyStatus.textContent = "";
}

function openInspections(token) {
  closeInspections();
  inspectionToken = token;
  inspectionArea.hidden = false;
  if (!inspectionSettings.apiUrl) {
    inspectionStatus.textContent = "Inspection submission is not connected yet.";
    return;
  }
  inspectionForm.hidden = false;
  historyArea.hidden = false;
  loadInspections(true);
}

async function inspectionRequest(method, token, data, cursor) {
  const url = new URL(inspectionSettings.apiUrl.replace(/\/$/, "") + "/inspections");
  if (cursor) url.searchParams.set("cursor", cursor);
  const headers = { Authorization: token };
  if (data) headers["Content-Type"] = "application/json";
  const response = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 403) {
    throw new Error("Access denied. Please sign out and sign in again.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Request failed.");
  return result;
}

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(new Error("Could not read the selected photograph."));
    reader.readAsDataURL(file);
  });
}

inspectionForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const token = inspectionToken;
  const productName = document.getElementById("product-name").value.trim();
  const defect = document.getElementById("defect").value;
  const file = document.getElementById("photo").files[0];
  if (!productName) {
    inspectionStatus.textContent = "Enter a product name.";
    return;
  }
  if (!file || !["image/jpeg", "image/png"].includes(file.type) || file.size > 2 * 1024 * 1024) {
    inspectionStatus.textContent = "Choose a JPEG or PNG photograph no larger than 2 MB.";
    return;
  }

  submitInspection.disabled = true;
  inspectionStatus.textContent = "Submitting inspection...";
  try {
    const photo = await readPhoto(file);
    if (token !== inspectionToken) return;
    await inspectionRequest("POST", token, { productName, defect, photo, contentType: file.type });
    if (token !== inspectionToken) return;
    inspectionForm.reset();
    inspectionStatus.textContent = "Inspection submitted successfully.";
    await loadInspections(true);
  } catch (error) {
    if (token === inspectionToken) inspectionStatus.textContent = error.message;
  } finally {
    submitInspection.disabled = false;
  }
});

function inspectionRow(record) {
  const row = document.createElement("tr");
  const photoCell = row.insertCell();
  const link = document.createElement("a");
  link.className = "photo-link";
  link.href = record.photoUrl;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const image = document.createElement("img");
  image.alt = "Photograph of " + record.productName;
  image.referrerPolicy = "no-referrer";
  link.append(image, "View full photo");
  photoCell.append(link);

  const product = row.insertCell();
  product.className = "product";
  product.textContent = record.productName;
  row.insertCell().textContent = record.defect;
  const date = row.insertCell();
  date.className = "date";
  date.textContent = new Date(record.createdAt).toLocaleString();
  const status = row.insertCell();
  status.className = "status";
  if (record.status === "Pending") status.classList.add("status-pending");
  if (record.status === "Reviewed") status.classList.add("status-reviewed");
  status.textContent = record.status;
  return { row, image };
}

function displayInspection(record) {
  const { row, image } = inspectionRow(record);
  image.onerror = () => {
    image.alt = "Photograph unavailable. Refresh to renew the photo link.";
  };
  image.src = record.photoUrl;
  inspectionList.append(row);
}

async function loadInspections(reset) {
  const token = inspectionToken;
  if (!token) return;
  refreshInspections.disabled = true;
  moreInspections.disabled = true;
  historyStatus.textContent = "Loading inspections...";
  try {
    const result = await inspectionRequest("GET", token, null, reset ? "" : nextInspection);
    if (token !== inspectionToken) return;
    if (reset) inspectionList.replaceChildren();
    for (const record of result.records) displayInspection(record);
    nextInspection = result.nextCursor || "";
    moreInspections.hidden = !nextInspection;
    historyStatus.textContent = inspectionList.childElementCount ? "" : "No inspections yet.";
  } catch (error) {
    if (token === inspectionToken) historyStatus.textContent = error.message;
  } finally {
    refreshInspections.disabled = false;
    moreInspections.disabled = false;
  }
}

refreshInspections.onclick = () => loadInspections(true);
moreInspections.onclick = () => loadInspections(false);
