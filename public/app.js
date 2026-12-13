"use strict";

const form = document.querySelector("#search-form");
const submitButton = document.querySelector("#submit-button");
const responsePanel = document.querySelector("#response");
const responseHeading = document.querySelector("#response-heading");
const responseNote = document.querySelector("#response-note");
const resultsCount = document.querySelector("#results-count");
const resultsContainer = document.querySelector("#results");

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function buildCard(job) {
  const card = makeElement("article", "job-card");
  const top = makeElement("div", "job-card-top");
  const titleWrap = makeElement("div", "job-title-wrap");
  titleWrap.append(makeElement("p", "job-company", job.company));
  titleWrap.append(makeElement("h3", "job-title", job.title));
  top.append(titleWrap, makeElement("span", "job-source", "Remotive listing"));
  card.append(top);

  const meta = makeElement("div", "job-meta");
  if (job.location) meta.append(makeElement("span", "meta-item", job.location));
  if (job.category) meta.append(makeElement("span", "meta-item", job.category));
  if (job.jobType) meta.append(makeElement("span", "meta-item", job.jobType));
  if (job.publishedAt) meta.append(makeElement("span", "meta-item", `Posted ${formatDate(job.publishedAt)}`));
  card.append(meta);

  if (job.salary) card.append(makeElement("p", "job-salary", job.salary));
  if (job.description) card.append(makeElement("p", "job-description", job.description));
  if (job.experienceNote) card.append(makeElement("p", "experience-note", job.experienceNote));
  if (job.matchedTerms && job.matchedTerms.length) {
    card.append(makeElement("p", "match-note", `Matched keywords: ${job.matchedTerms.join(", ")}`));
  }

  const actions = makeElement("div", "job-actions");
  actions.append(makeElement("span", "source-label", "Source: Remotive"));
  const link = makeElement("a", "view-link", "View original listing ↗");
  try {
    const listingUrl = new URL(job.url);
    if (listingUrl.protocol === "https:") {
      link.href = listingUrl.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      actions.append(link);
    }
  } catch {
    // Skip a source link if the listing URL is malformed.
  }
  card.append(actions);
  return card;
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitButton.innerHTML = isLoading
    ? '<span class="spinner" aria-hidden="true"></span> Searching…'
    : 'Find matching jobs <span aria-hidden="true">↗</span>';
}

function showError(message) {
  responsePanel.hidden = false;
  responseHeading.textContent = "Listings aren’t available right now.";
  resultsCount.textContent = "";
  responseNote.textContent = message;
  resultsContainer.replaceChildren();
}

for (const chip of document.querySelectorAll(".suggestion-chip")) {
  chip.addEventListener("click", () => {
    document.querySelector("#query").value = chip.dataset.query || "";
    document.querySelector("#skills").value = chip.dataset.skills || "";
    document.querySelector("#job-search").scrollIntoView({ behavior: "smooth", block: "start" });
    document.querySelector("#query").focus({ preventScroll: true });
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const params = new URLSearchParams({
    q: String(data.get("query") || ""),
    skills: String(data.get("skills") || ""),
    location: String(data.get("location") || ""),
    experience: String(data.get("experience") || "")
  });

  responsePanel.hidden = false;
  responseHeading.textContent = "Finding relevant openings…";
  resultsCount.textContent = "";
  responseNote.textContent = "Comparing your search with the available remote listings.";
  resultsContainer.replaceChildren();
  setLoading(true);

  try {
    const response = await fetch(`/api/jobs?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Please try again in a moment.");

    const requestText = String(data.get("query") || "").trim();
    responseHeading.textContent = payload.totalMatches
      ? `Good starting points for “${requestText}”`
      : `No close matches for “${requestText}” yet`;
    resultsCount.textContent = `${payload.totalMatches} ${payload.totalMatches === 1 ? "match" : "matches"}`;
    responseNote.textContent = payload.stale
      ? "The source could not refresh, so these are the last cached listings."
      : `Sorted by keyword relevance · Source checked ${formatDate(payload.fetchedAt)} · Check each listing for full requirements.`;

    for (const job of payload.jobs) resultsContainer.append(buildCard(job));
    if (!payload.jobs.length) {
      const empty = makeElement("div", "empty-state");
      empty.append(makeElement("strong", "", "Try a broader search."));
      empty.append(makeElement("p", "", "Use a role title or one or two key skills. Remote roles may also have country restrictions."));
      resultsContainer.append(empty);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    setLoading(false);
  }
});
