# Changelog

What each release changed for users. The format follows
[Keep a Changelog](https://keepachangelog.com/en/2.0.0/). Version numbers and
the release process are set out in `docs/release-standard.md`. GitHub releases
are generated from this file.

## [Unreleased]

## [1.4.0] - 2027-01-02

### Removed
- Stories more than six months old leave the site. Each is first stored in a
  private encrypted archive.

## [1.3.0] - 2027-01-02

### Added
- The site counts visits, without cookies. The Privacy page says what is
  recorded and has a button to stop your visits being counted.
- Clicks on each advert are counted as a daily total. Nothing about the person
  who clicked is stored.

### Changed
- The Privacy and Advertise pages describe what is now counted.

## [1.2.0] - 2027-01-02

### Changed
- A link to a story that is no longer on the site opens a page that says stories
  can be removed once they are six months old, with a link to search. No stories
  have been removed yet.
- Stories already more than six months old when a publisher's feed is read are
  not added.

## [1.1.2] - 2026-12-30

### Fixed
- Searching for a very common word, such as "nigeria", no longer takes up to 20
  seconds. Totals above 5,000 are shown as "5,000+".

## [1.1.1] - 2026-12-30

### Fixed
- Search ignores capitals. A search for "nigeria" found six stories because it
  only matched the word in lower case; it now finds every story that mentions
  Nigeria. Several words can be typed in any order, the start of a word is
  enough ("elect" finds "election"), and results come back faster.

## [1.1.0] - 2026-12-27

### Changed
- The welcome email comes from hello@africannewsfeed.news instead of an address
  on notifications.africannewsfeed.news.

## [1.0.5] - 2026-12-23

### Fixed
- The newsletter form thanks people for subscribing and confirms the address.
  New subscribers whose welcome email could not be sent were told they might
  already be on the list.

## [1.0.4] - 2026-12-23

### Fixed
- Newsletter sign-up works again. Since 24 October every attempt failed with
  a message about the reader's connection, and no address was saved.
- The unsubscribe page, and the unsubscribe button some mail apps show, work
  again. They failed for the same reason.
- The sign-up form mentions the reader's connection only when the request
  could not be sent. A fault on the site is described as one.

## [1.0.3] - 2026-12-23

### Security
- Zod, which the API uses to check data, updated from version 3 to 4.6.7.
  This closes a high-severity issue where very large lists could exhaust
  memory. The API checks no visitor-supplied lists with it, so it could not
  be reached here.
- The Resend email library updated from 6.9.4 to 6.51.0. It no longer includes
  uuid, which had a moderate buffer issue. The API did not use the affected
  functions.
- esbuild, which builds the API and the website, updated from 0.27.3 to
  0.28.2. This closes an issue that let its development server on Windows
  expose files. It never runs on the live site.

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

[Unreleased]: https://github.com/JayIkaz/African-News-Feed/compare/v1.4.0...HEAD
[1.4.0]: https://github.com/JayIkaz/African-News-Feed/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/JayIkaz/African-News-Feed/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/JayIkaz/African-News-Feed/compare/v1.1.2...v1.2.0
[1.1.2]: https://github.com/JayIkaz/African-News-Feed/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/JayIkaz/African-News-Feed/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.5...v1.1.0
[1.0.5]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.4...v1.0.5
[1.0.4]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/JayIkaz/African-News-Feed/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/JayIkaz/African-News-Feed/releases/tag/v1.0.0
