# Dr. Muskan Goyal: personal website

A fast static website: her journey, articles and knowledge sharing. There is no database or server to maintain. Every push to `main` rebuilds and publishes https://drmuskangoyal.pixeltocloud.com, so work on another branch until a change is approved.

## On your computer

Needs [Node](https://nodejs.org) 22 or newer.

```
npm install
npm start         # review copy, drafts included, at http://localhost:4173
npm run status    # where every article stands, and which reviews are due
npm test          # tests the publishing rules
npm run build     # builds dist/, exactly what visitors see
npm run check     # looks for broken links, missing alt text and private details in dist/
```

`npm run preview` also builds the review copy without a server. Open `preview/index.html`.

## Where things are

| To change | Edit |
|---|---|
| Public contact details, analytics, Search Console code | `content/site.json` |
| Introduction, qualifications, milestones, skills, interests | `content/profile.json` |
| Article topics | `content/categories.json` |
| Qualified reviewers | `content/reviewers.json` |
| Photo descriptions and sizes | `content/media.json` |
| Articles | one file each in `content/articles/` |

Page templates are in `lib/`, and the design and motion are in `src/`. `.pages.yml` describes the articles for [Pages CMS](https://app.pagescms.org), which gives a form-based editor. Pages CMS saves to the branch you pick there.

The two large lines on the homepage are `lines` in `profile.json`. They are written for the site, not quotes from Dr. Muskan, so they carry no quotation marks or name. Replace them there when she has chosen her own words.

In `profile.json`, the lists under `records` (internship, registration, employment, certifications, research and so on) can stay empty. A section appears on the site once its list has an entry, so add one only when there is a document behind it.

The contact page shows a button for each of `email`, `linkedin` and `instagram` in `site.json` that is filled in.

## From idea to published article

`status` moves through `idea`, `draft`, `fact-check`, `medical-review`, `approved`, `published` and, at the end, `archived`. Only `published` articles get a page. Anything earlier shows as a title marked "Planned" or "Being checked", or "Coming soon" if the article has `coming_soon: true`.

The build stops unless a published article has:

| Article | Needs |
|---|---|
| Every article | `published`, `approved_by` and `approved_on` |
| Personal topics (`"review": "owner"`) | `approved_by: muskan-goyal` |
| Medical topics (`"review": "medical"`) | `reviewer` (an id from `reviewers.json`), `reviewed`, `review_due`, and sources |
| Anything with `ai_assisted: true` | sources |

Each source needs a `title`, `publisher`, https `url` and the date it was `checked`. When `review_due` passes, `npm run status` lists the article.

These fields record a person's decision. Fill them in only after that person has read the article.

A reviewer looks like this in `reviewers.json`:

```json
[{ "id": "dr-name", "name": "Dr. Full Name", "qualification": "MD (Medicine)" }]
```

### Hindi

Add a second file with `lang: hi`, the same `slug`, and `translation_of:` set to that slug. It is published at `/hi/articles/<slug>/` and the two versions link to each other.

## Keep out of this repository

The repository is public, and so are the drafts in it. Never add the CV, certificates, private phone numbers or email addresses, patient information, or original photos. Images here are resized copies with their metadata removed.
