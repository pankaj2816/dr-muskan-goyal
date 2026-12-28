# Dr. Muskan Goyal: personal website

A fast static website: her journey, articles and knowledge sharing. There is no database or server to maintain.

## Everyday editing

| To change | Edit |
|---|---|
| Name, intro, facts, skills, email and social links | `content/site.json` |
| Journey milestones | `content/journey.json` |
| Topics marked "Coming soon" | `content/upcoming.json` |
| Articles | one file each in `content/articles/` |

Every push to `main` rebuilds and publishes the site. `.pages.yml` also describes the articles for [Pages CMS](https://app.pagescms.org), which gives a form-based editor.

## Publishing an article

1. Muskan reads the draft and corrects it so that it is accurate and in her own voice.
2. Change `status: draft` to `status: published`.
3. A `health` article also needs `reviewer:` (a qualified doctor's name) and `sources:`. The build stops if either is missing.

Drafts never appear on the live site. Their titles show as "Coming soon".

## On your computer

Needs Node 22 or newer.

```
npm install
npm run preview   # builds into preview/, drafts included
npm run build     # builds into dist/, exactly what visitors see
npm run check     # looks for broken links and private details in dist/
```

Open `preview/index.html` in a browser.

## Going live on GitHub Pages

1. Make the repository public (Settings, General, Danger Zone).
2. Settings, Pages, Source: **GitHub Actions**.
3. Actions, Publish website, Run workflow.

For a custom domain, set it under Settings, Pages, and change `url` in `content/site.json`.

## Keep out of this repository

CV, certificates, phone numbers, patient information and original photos. Images here are resized copies with their metadata removed.
