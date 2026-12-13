"use strict";

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "am", "at", "be", "by", "find", "for", "from",
  "have", "i", "in", "is", "job", "jobs", "looking", "me", "my", "of", "on",
  "or", "opening", "openings", "please", "position", "positions", "role",
  "search", "the", "to", "want", "with", "work", "years", "year", "yrs"
]);

function tokens(value) {
  return String(value || "")
    .toLowerCase()
    .match(/[a-z0-9+#.]+/g) || [];
}

function uniqueTerms(values) {
  return [...new Set(values.flatMap(tokens).filter((term) => term.length > 1 && !STOP_WORDS.has(term)))];
}

function parseYears(value) {
  const match = String(value || "").match(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/i);
  if (match) return Number(match[1]);

  const plainNumber = String(value || "").trim().match(/^\d{1,2}$/);
  return plainNumber ? Number(plainNumber[0]) : null;
}

function plainText(value) {
  return String(value || "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

function scoreJob(job, terms, skillTerms, requiredYears) {
  const title = String(job.title || "").toLowerCase();
  const category = String(job.category || "").toLowerCase();
  const tags = (Array.isArray(job.tags) ? job.tags.join(" ") : "").toLowerCase();
  const description = plainText(job.description).toLowerCase();
  const searchable = [title, category, tags, description].join(" ");
  let score = 0;
  const matchedTerms = [];

  for (const term of terms) {
    if (title.includes(term)) {
      score += 5;
      matchedTerms.push(term);
    } else if (category.includes(term) || tags.includes(term)) {
      score += 3;
      matchedTerms.push(term);
    } else if (description.includes(term)) {
      score += 1;
      matchedTerms.push(term);
    }
  }

  for (const term of skillTerms) {
    if (searchable.includes(term)) {
      score += title.includes(term) ? 4 : 2;
      if (!matchedTerms.includes(term)) matchedTerms.push(term);
    }
  }

  let experienceNote = "Experience requirements are not structured by this source.";
  if (requiredYears !== null) {
    const experienceMentions = [...description.matchAll(/\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/g)]
      .map((match) => Number(match[1]));
    if (experienceMentions.length) {
      const bestMention = Math.max(...experienceMentions);
      experienceNote = bestMention >= requiredYears
        ? `Listing mentions ${bestMention}+ years.`
        : `Listing mentions ${bestMention} years; review the description for fit.`;
      score += bestMention >= requiredYears ? 2 : -1;
    } else {
      experienceNote = "Experience level isn't stated clearly; review the listing.";
    }
  }

  return { score, matchedTerms, experienceNote };
}

function matchesLocation(job, requestedLocation) {
  const requested = String(requestedLocation || "").trim().toLowerCase();
  if (!requested) return true;

  const allowed = String(job.candidate_required_location || "").toLowerCase();
  if (!allowed || /worldwide|anywhere|global|all countries|everywhere/.test(allowed)) return true;

  return allowed.includes(requested) || requested.split(/[\s,]+/).filter(Boolean).some((part) => allowed.includes(part));
}

function searchJobs(jobs, filters) {
  const requestTerms = uniqueTerms([filters.query]);
  const skillTerms = uniqueTerms([filters.skills]);
  const requiredYears = parseYears(filters.experience) ?? parseYears(filters.query);
  const location = String(filters.location || "").trim();
  const ranked = [];

  for (const job of jobs) {
    if (!matchesLocation(job, location)) continue;

    const match = scoreJob(job, requestTerms, skillTerms, requiredYears);
    if (requestTerms.length || skillTerms.length) {
      if (match.score <= 0) continue;
    }

    ranked.push({
      id: String(job.id),
      title: plainText(job.title) || "Untitled role",
      company: plainText(job.company_name) || "Company not listed",
      location: plainText(job.candidate_required_location) || "Remote location not specified",
      salary: plainText(job.salary),
      category: plainText(job.category),
      jobType: plainText(job.job_type).replaceAll("_", " "),
      publishedAt: job.publication_date || null,
      description: plainText(job.description).slice(0, 280),
      url: job.url,
      source: "Remotive",
      score: match.score,
      matchedTerms: match.matchedTerms,
      experienceNote: match.experienceNote
    });
  }

  ranked.sort((a, b) => b.score - a.score || String(b.publishedAt).localeCompare(String(a.publishedAt)));
  return {
    totalMatches: ranked.length,
    jobs: ranked.slice(0, 30)
  };
}

module.exports = { searchJobs };
