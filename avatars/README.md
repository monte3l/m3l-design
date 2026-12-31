# Avatars

The personal GitHub avatars for `enri3l` and `giulmonte`. They belong to the MONTE3L brand but not to the design system, so a release never copies them into another repository.

Each is the brand's peak repeated inward like the contour lines of a map, with a bright summit, centred for the circle GitHub crops it to. The two are the same shape with the palettes swapped: `enri3l` is light on a dark ground and `giulmonte` is dark on a light one, so neither is the default.

| File | Use |
| --- | --- |
| `enri3l.svg`, `giulmonte.svg` | The source. A square, so a platform that crops to a circle and one that does not both work |
| `enri3l-1024.png`, `giulmonte-1024.png` | A larger copy for other platforms and print |
| `enri3l-500.png`, `giulmonte-500.png` | GitHub's recommended size |

To set one, open **Settings**, then **Public profile**, and upload the 500 px PNG as the profile picture. GitHub has no API for it.

## GitHub Apps

`apps/` holds one avatar for each of the organization's five GitHub Apps. They share one frame, a single pale peak on the solid accent ground, so they read as a family and not as a person (the personal avatars use contours and no emblem). The emblem cut into the peak tells them apart, and holds at 40 px.

| App | Emblem | Does |
| --- | --- | --- |
| `monte3l-release` | A flag on the summit | Opens the release pull request and publishes |
| `monte3l-sync` | Two arrows chasing each other | Syncs workflow templates and best-practice files |
| `monte3l-env-janitor` | A broom | Cleans up environment secrets |
| `monte3l-audit` | A lens with a tick | Reads settings for the baseline audit, read-only |
| `monte3l-planning` | A dotted route to a destination | Keeps the project board in step |

Each has `apps/<name>.svg` and `apps/<name>-500.png`. To set one, open the organization's **Settings**, then **GitHub Apps**, **Edit** the App, and upload the PNG under **Display information**. GitHub has no API for it.

## Slack app

`slack/` holds the icon of `monte3l-alerts`, the Slack app that reports a failed workflow. It uses the same frame as the GitHub Apps, with an exclamation mark cut into the peak, so the peak reads as a warning sign. The mark is heavier than the App emblems because Slack shows the icon as small as 36 px.

| Field in Slack | Value |
| --- | --- |
| App name | `monte3l-alerts` |
| Short description | Posts to Slack when a workflow fails or times out on a monte3l repository's default branch. |
| Long description | monte3l-alerts tells you when an automated check or release stops working. It posts one line when a GitHub Actions workflow fails or times out on the default branch of a monte3l repository: the result, the repository, the workflow, what triggered it and a link to the run. It never posts log text, commit messages or pull request titles. |
| Background color | `#692746`, the light value of `color-accent-default` and the ground of the icon |
| App icon | `slack/alerts-1024.png` |

The source is `slack/alerts.svg`. The icon is a full square, because Slack rounds the corners itself. To set these, open the app at [api.slack.com/apps](https://api.slack.com/apps), then **Basic Information**, then **Display Information**.

## Colours and licence

The colours come from the design tokens (the wine ramp, `color-text-primary` and `color-surface-default`). Rebuild with `node bin/build-brand.mjs`; the files are generated, so do not edit them.

The files are under the MONTE3L brand licence, `LICENSES/LicenseRef-MONTE3L-Brand.txt`, not MIT.
