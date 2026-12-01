# Jobs Finder

Finds jobs that match your skills from many sources and ranks them for you. It runs entirely on your own machine: one Next.js app and one SQLite file.

**Targets:** Vietnam-based roles and remote roles open worldwide.

## Sources

Only official APIs and feeds, so the app stays within each site's terms. Every source is free and needs no key.

| Source                                         | Type                  | What it adds                                                           |
| ---------------------------------------------- | --------------------- | ---------------------------------------------------------------------- |
| [Remotive](https://remotive.com)               | API                   | Remote software jobs (fetched at most every 6 hours, as Remotive asks) |
| [Remote OK](https://remoteok.com)              | API                   | Remote jobs                                                            |
| [Jobicy](https://jobicy.com)                   | API                   | Remote dev jobs open to Asia-Pacific (every 6 hours)                   |
| [We Work Remotely](https://weworkremotely.com) | RSS                   | Front-end and full-stack remote jobs                                   |
| [Arbeitnow](https://www.arbeitnow.com)         | API                   | Mostly European jobs; few pass the location filter                     |
| Greenhouse / Lever / Ashby                     | Public job-board JSON | Companies listed in [`config/companies.json`](config/companies.json)   |

Each job links back to the source it came from.

### How jobs are filtered and ranked

1. **Title**: only software engineering roles are kept (sales, support, design, firmware and similar roles are dropped).
2. **Location**: a job is kept when it's in one of your profile's locations (Vietnam includes Hanoi, Ho Chi Minh City and Da Nang), or when it's remote and open worldwide, to APAC or Asia, or to a list of countries that includes yours. Remote jobs limited to other regions ("US only", "Remote, Japan") are dropped.
3. **Score (0–100)**: weighted skills found in the job (title matches count double), plus points for a frontend/web/mobile title and a senior title. Junior titles and salaries below your minimum lose points.
4. **De-duplication**: the same company and title from several sources becomes one job, listing every source.

To watch more companies, add their board slug to `config/companies.json`. The slug is the part of the board URL after the host, such as `boards.greenhouse.io/<slug>`.

## Run locally

Requires Node 24 (see `.nvmrc`).

```bash
nvm use
npm install
cp .env.example .env.local   # API keys are optional
npm run db:migrate           # creates data/jobs.db
npm run dev                  # http://localhost:3000
npm run fetch                # or use "Fetch new jobs" in the app
```

## Your profile

Jobs are searched and ranked against your profile: weighted skills, target roles, locations, remote preference, minimum salary and resume text. Edit it at `/profile`, or load it from a JSON file:

```bash
cp profile.example.json data/profile.json   # then edit it
npm run profile:seed                        # or: npm run profile:seed -- path/to/file.json
```

Everything in `data/` is gitignored, so your profile and resume stay on your machine.

## Claude match scoring (optional)

Keyword scores are quick but shallow. Claude reads each job against your resume and returns:

- a 0–100 fit score, which then sorts the list ahead of the keyword score
- a one- or two-sentence summary of the fit
- matched strengths and **gaps** (requirements you lack)
- whether you can actually take the job from your location. Jobs that need US residence or an EU permit, for example, are flagged and capped at 30.

Setup: add `ANTHROPIC_API_KEY` to `.env.local`. Then click **Score with Claude** in the app, or run:

```bash
npm run match                 # top 30 new/saved jobs without a current Claude score
npm run match -- --limit 10
```

**Cost:**

- Only the best jobs by keyword score are sent, so you choose how many.
- A job is scored once and scored again only when your profile changes.
- Your profile and resume form a cached prefix, so each job mostly costs its own description.
- Each run prints the tokens used and an estimated cost.

The default model is `claude-opus-5-5` at low effort. Set `JOBS_FINDER_MODEL=claude-sonnet-5-5` or `claude-haiku-5-5` to spend less. Job descriptions longer than 15,000 characters are cut off, and the prompt tells Claude when that happens.

## Scripts

| Script                               | What it does                                                                                       |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | Start the app                                                                                      |
| `npm run fetch`                      | Fetch jobs from all sources (`-- --force` ignores rate limits; `-- remotive jobicy` picks sources) |
| `npm run match`                      | Score the top jobs with Claude (`-- --limit 10`)                                                   |
| `npm run profile:seed`               | Load a profile from `data/profile.json`                                                            |
| `npm test`                           | Run unit tests (Vitest)                                                                            |
| `npm run typecheck` / `npm run lint` | Check the code                                                                                     |
| `npm run db:generate`                | Write a migration after changing `src/lib/db/schema.ts`                                            |
| `npm run db:migrate`                 | Apply migrations to the local database                                                             |
| `npm run db:studio`                  | Browse the database                                                                                |

## Roadmap

1. ~~Scaffold: Next.js, SQLite with Drizzle, source interface~~
2. ~~Profile page: skills, roles, locations, resume~~
3. ~~Free sources: Remotive, Remote OK, Jobicy, We Work Remotely, Arbeitnow, Greenhouse/Lever/Ashby boards~~
4. ~~Pipeline (filter, de-duplicate, keyword score) and the job list UI~~
5. ~~Claude match scoring with reasons, gaps and an eligibility check~~
6. More sources (JSearch for LinkedIn/Glassdoor, Vietnamese job sites), scheduled fetching, and optional scraper adapters

```

```
