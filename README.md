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
3. ~~Free sources: Remotive, Remote OK, Jobicy, We Work Remotely, Arbeitnow, Greenhouse/Lever/Ashby boards~~
4. ~~Pipeline (filter, de-duplicate, keyword score) and the job list UI~~
5. Claude match scoring with reasons and missing skills
6. More sources (JSearch for LinkedIn/Glassdoor, Vietnamese job sites), scheduled fetching, and optional scraper adapters
```
