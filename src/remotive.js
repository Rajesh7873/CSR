"use strict";

const API_URL = "https://remotive.com/api/remote-jobs";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let cache = null;
let inFlightRequest = null;

async function fetchListings() {
  const response = await fetch(API_URL, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    throw new Error(`Remotive returned HTTP ${response.status}.`);
  }

  const payload = await response.json();
  if (!payload || !Array.isArray(payload.jobs)) {
    throw new Error("Remotive returned an unexpected response.");
  }

  return {
    jobs: payload.jobs,
    fetchedAt: new Date().toISOString()
  };
}

async function getRemoteJobs() {
  if (cache && Date.now() - cache.fetchedAtMs < CACHE_TTL_MS) {
    return { jobs: cache.jobs, fetchedAt: cache.fetchedAt, stale: false };
  }

  if (inFlightRequest) {
    return inFlightRequest;
  }

  inFlightRequest = (async () => {
    try {
      const fresh = await fetchListings();
      cache = {
        jobs: fresh.jobs,
        fetchedAt: fresh.fetchedAt,
        fetchedAtMs: Date.now()
      };
      return { jobs: cache.jobs, fetchedAt: cache.fetchedAt, stale: false };
    } catch (error) {
      if (cache) {
        return { jobs: cache.jobs, fetchedAt: cache.fetchedAt, stale: true };
      }
      throw error;
    } finally {
      inFlightRequest = null;
    }
  })();

  return inFlightRequest;
}

module.exports = { getRemoteJobs };
