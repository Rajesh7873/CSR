# Job Search Chat

A small Node.js prototype for finding remote jobs through a conversational search form.

## First milestone

- Search by role, skills, location, and years of experience.
- Rank actual listings against the request and show the reason and source link.
- Keep the source adapter isolated so an approved LinkedIn integration can be added later.

The current prototype uses Remotive's public remote-jobs API. It does not access LinkedIn. LinkedIn prohibits unauthorized scraping and automated access; any LinkedIn integration needs an approved access path.

## Source rules and limits

Remotive's public API returns remote listings, requires attribution and a link back to each listing, and says listings are delayed by 24 hours. Its guidance recommends fetching no more than four times a day. The server caches the complete response for 24 hours and filters searches locally. Search messages are not sent to Remotive.

## Matching behavior

This is an initial retrieval demo, not a trained AI system. Matching is keyword based and inspectable. Experience is treated as a preference because listings do not expose consistent structured experience requirements. When the listing doesn't state experience clearly, the app says so instead of guessing.

## Run locally

Requires Node.js 18 or later.

```sh
npm start
```

Then open http://localhost:3000.

## Roadmap

1. Get feedback on the remote-job search flow and matching.
2. Add a language model to interpret free-form requests, with results grounded in source listings.
3. Add more sources only when their API access and display terms allow it.
4. Evaluate LinkedIn partner access separately before integrating it.
