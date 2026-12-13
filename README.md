# Job Search Chat

A small, reviewable prototype for finding remote jobs through a conversational search box.

## First milestone

- Accept a free-form request with a role, skills, experience, and location.
- Search a permitted job source and rank listings against the request.
- Show source attribution and a direct link for every listing.
- Keep job-source adapters separate so an approved LinkedIn integration can be added later.

The first adapter is planned for Remotive's public remote-jobs API. This does not access LinkedIn. LinkedIn prohibits unauthorized scraping and automated access, and its public developer APIs do not provide a general job-search feed. Any LinkedIn integration would require an approved access path.

## Data source constraints

Remotive's public API returns remote jobs and requires attribution with links back to Remotive. Its public listings are delayed by 24 hours, and its API guidance recommends fetching no more than four times a day. The prototype should cache results and filter the cached data locally; it must not fetch once per chat message.

The first milestone is a demo, not a trained AI system. Search understanding and ranking will be explicit and inspectable. A language model can be added later to interpret requests, with results still grounded in source listings.

## Run locally

```sh
npm start
```

Then open http://localhost:3000.

## Roadmap

1. Ship the Remotive-backed conversational search prototype.
2. Gather feedback on search quality and preferred regions.
3. Add an AI intent parser and additional sources with appropriate API access.
4. Evaluate LinkedIn partner access separately before integrating it.
