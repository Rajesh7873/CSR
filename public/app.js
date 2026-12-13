"use strict";

const form = document.querySelector("#search-form");
const submitButton = document.querySelector("#submit-button");
const responsePanel = document.querySelector("#response");
const responseHeading = document.querySelector("#response-heading");
const responseNote = document.querySelector("#response-note");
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
  top.append(titleWrap);

  const badge = makeElement("span", "job-source", "Remotive");
  top.append(badge);
  card.append(top);

  const meta = makeElement("div", "job-meta");
  if (job.location) meta.append(makeElement("span", "meta-item", job.location));
  if (job.category) meta.append(makeElement("span", "meta-item", job.category));
  if (job.jobType) meta.append(makeElement("span", "meta-item", job.jobType));
  if (job.publishedAt) meta.append(makeElement("span", "meta-item", `Posted ${formatDate(job.publishedAt)}`));
  card.append(meta);

  if (job.salary) card.append(makeElement("p", "job-salary", job.salary));
  if (job.description) card.append(makeElement("p", "job-description", job.description));

  const detail = makeElement("p", "experience-note", job.experienceNote);
  card.append(detail);

  if (job.matchedTerms && job.matchedTerms.length) {
    card.append(makeElement("p", "match-note", `Matches: ${job.matchedTerms.join(", ")}`));
  }

  const actions = makeElement("div", "job-actions");
  const source = makeElement("span", "source-label", "Source: Remotive");
  actions.append(source);
  const link = makeElement("a", "view-link", "View original listing ↗");
  link.href = job.url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  actions.append(link);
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
  responseHeading.textContent = "I couldn’t load listings just now.";
  responseNote.textContent = message;
  resultsContainer.replaceChildren();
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
  responseHeading.textContent = "Looking through remote listings…";
  responseNote.textContent = "Matching your request against current source data.";
  resultsContainer.replaceChildren();
  setLoading(true);

  try {
    const response = await fetch(`/api/jobs?${params.toString()}`);
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Please try again in a moment.");

    const requestText = String(data.get("query") || "").trim();
    responseHeading.textContent = payload.totalMatches
      ? `I found ${payload.totalMatches} ${payload.totalMatches === 1 ? "listing" : "listings"} for “${requestText}”.`
      : `I didn’t find a close match for “${requestText}”.`;

    responseNote.textContent = payload.stale
      ? "Showing the last cached listings because the source could not be refreshed."
      : `Sorted by keyword relevance. Source cache refreshed ${formatDate(payload.fetchedAt)}. Experience details can be incomplete in source listings.`;

    for (const job of payload.jobs) resultsContainer.append(buildCard(job));
    if (!payload.jobs.length) {
      const empty = makeElement("div", "empty-state");
      empty.append(makeElement("strong", "", "Try broadening the search."));
      empty.append(makeElement("p", "", "Use a role or one or two key skills. Some remote jobs restrict eligible countries."));
      resultsContainer.append(empty);
    }
  } catch (error) {
    showError(error.message);
  } finally {
    setLoading(false);
  }
});
