# Changelog

What each release changed for users. The format follows
[Keep a Changelog](https://keepachangelog.com/en/2.0.0/). Version numbers and
the release process are set out in `docs/release-standard.md`. GitHub releases
are generated from this file.

## [Unreleased]

## [1.0.2] - 2026-12-20

### Fixed
- Pages could slow down or stall because the database was running out of its
  disk allowance. The news import no longer rewrites stories that have not
  changed, and the country list and category counts now come from indexes
  rather than reading every story.

## [1.0.1] - 2026-12-18

### Security
- The API's request handling (Express, path-to-regexp, body-parser, qs and
  proxy-addr) updated to fixed versions. This closes denial-of-service issues
  in route matching and request parsing. The proxy-addr IP spoofing issue
  needs a subnet-based proxy trust setting, which the API does not use.
- Drizzle ORM updated from 0.45.1 to 0.45.2, which fixes SQL injection
  through improperly escaped identifiers. The API builds no identifiers from
  user input, so it could not be reached here.
- lodash, used by the website's charts, updated from 4.17.23 to 4.18.1.
- The API code generator (Orval) and the website's build tools updated to
  fixed versions. These never run on the live site.
- Not updated: Zod (the fix is only in Zod 4) and uuid (inside the Resend
  email library). Recorded in `docs/open-items.md`.

## [1.0.0] - 2026-12-18

### Added
- First numbered release, covering the site as it runs at
  www.africannewsfeed.news today: headlines from African publishers' RSS
  feeds, browsing by section, country and publisher, search, English
  translation of French, Portuguese and Arabic stories, newsletter sign-up,
  and share pages and a sitemap for crawlers.
- Releases are numbered from here on. Earlier changes are in the merged pull
  requests (#1 to #34).

[Unreleased]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.2...HEAD
[1.0.2]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JayIkaz/African-News-Feed/releases/tag/v1.0.0
