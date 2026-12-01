# Jobs Finder

Finds jobs that match your skills from many sources and ranks them for you. It runs entirely on your own machine: one Next.js app and one SQLite file.

**Targets:** Vietnam-based roles and remote roles open worldwide.

## Sources

Official APIs and feeds come first, so the app stays within each site's terms. Scrapers may come later as separate adapters that stay off by default.

| Source                                          | Type                  | Covers                                                         |
| ----------------------------------------------- | --------------------- | -------------------------------------------------------------- |
| JSearch (RapidAPI)                              | API                   | Google for Jobs, which includes LinkedIn, Glassdoor and Indeed |
| Adzuna                                          | API                   | Jobs in many countries                                         |
| Greenhouse / Lever / Ashby                      | Public job-board JSON | Companies you choose to watch                                  |
| Remotive, RemoteOK, Arbeitnow, We Work Remotely | API / RSS             | Remote jobs                                                    |

A source whose API key is missing is skipped.

## Run locally

Requires Node 24 (see `.nvmrc`).

```bash
nvm use
npm install
cp .env.example .env.local   # add API keys; all are optional
npm run db:migrate           # creates data/jobs.db
npm run dev                  # http://localhost:3000
```

## Your profile

Jobs are searched and ranked against your profile: weighted skills, target roles, locations, remote preference, minimum salary and resume text. Edit it at `/profile`, or load it from a JSON file:

```bash
cp profile.example.json data/profile.json   # then edit it
npm run profile:seed                        # or: npm run profile:seed -- path/to/file.json
```

Everything in `data/` is gitignored, so your profile and resume stay on your machine.

```

## Scripts

| Script                               | What it does                                            |
| ------------------------------------ | ------------------------------------------------------- |
| `npm run dev`                        | Start the app                                           |
| `npm run typecheck` / `npm run lint` | Check the code                                          |
| `npm run db:generate`                | Write a migration after changing `src/lib/db/schema.ts` |
| `npm run db:migrate`                 | Apply migrations to the local database                  |
| `npm run db:studio`                  | Browse the database                                     |

## Roadmap

1. ~~Scaffold: Next.js, SQLite with Drizzle, source interface~~
2. ~~Profile page: skills, roles, locations, resume~~
3. First sources: JSearch, Remotive, Greenhouse/Lever
4. Pipeline (normalize, de-duplicate, keyword score) and the job list UI
5. Claude match scoring with reasons and missing skills
6. More sources, a `npm run fetch` CLI for cron, and optional scraper adapters
```
