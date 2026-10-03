# Homepage Analytics (Umami)

## Configuration And Deployment

Umami Cloud is configured and enabled in `assets/analytics-config.js`, using
website ID `1c4dbb69-ef17-497e-8dfc-104a16211b2e` and tracker URL
`https://cloud.umami.is/script.js`. Collection starts on the public website only
after these local changes are deployed. Local previews remain excluded.

The website ID and script URL are public configuration, not account credentials.
No account password or API secret belongs in this repository.

1. Use Umami Cloud, or an existing self-hosted Umami server. GitHub Pages cannot
   host the Umami backend/database. Cloud plan availability and limits are subject
   to the service's current terms.
2. Add `zhuxinzhang.github.io` as a website in your private Umami dashboard.
3. Copy the website's tracking code. Put its `data-website-id` into `websiteId`
   and its `src` into `scriptUrl` in `assets/analytics-config.js`.
4. Set `enabled: true`. Leave `domains` restricted to the public website. The
   tracker also requires HTTPS, so file previews and localhost tests do not send
   production events.
5. Deploy the changed files to GitHub Pages. Open the live homepage, then verify
   a pageview and a DOI click in your private dashboard. Local edits alone do not
   change the deployed website. No deployment is performed by this integration.

Use the exact tracker URL supplied by your own installation rather than assuming
a Cloud endpoint. This integration uses the Umami v2+ tracker functions. Keep the
dashboard private; do not enable a public share URL for visitor data.

## Metrics

| Metric | Where to look | Meaning |
| --- | --- | --- |
| Visits / visitors / pageviews | Website overview | Umami's built-in metrics; each loaded document sends one pageview. |
| Traffic sources | Referrers | Referring origin only; paths, queries and fragments are removed. Direct visits and browsers suppressing referrers may have no source. |
| DOI clicks | `doi-click` event | Event data `doi` identifies the paper. Primary/keyboard and middle clicks are supported. |
| CV clicks | `cv-click` event | Supported when a real CV link is added with `data-analytics="cv"`. There is currently no CV link to track. |
| Effective page time | `active-time` event, `seconds` property | Incremental whole seconds, not cumulative totals. |

Active time counts only visible page time, pausing after 60 seconds without a
pointer, keyboard, touch or scroll interaction. The initial visible period and a
return to the visible tab start a fresh 60-second window. This is an activity
estimate, not proof of reading or continuous attention. There is no cross-tab
deduplication.

Time is reported every 30 seconds and on visibility changes / page exit. A
back-forward cache restore continues the same document's measurement without
adding another pageview or counting its time away. Reports are best effort:
ad blockers, browser shutdown and network failures can lose events, especially
the last exit report. Navigation is never delayed to deliver a click event.

Sum the numeric `seconds` property for `active-time` events to get total active
time. Do not use the number of time events or average each event's `seconds` as
the average visit duration. Umami's built-in visit duration uses a different
definition. If your dashboard only lists property values, use a numeric data
report or a private export to calculate the sum. Dividing that sum by pageviews
is an approximate active-time-per-pageview metric, not a per-person duration.
These custom events consume event quota; monitor your plan's limits.

To add a CV later, mark the actual link, for example:

```html
<a href="assets/cv.pdf" data-analytics="cv">CV</a>
```

Do not add this example link until the file exists. Ordinary email, GitHub,
publication figure and navigation links are not custom tracked.

## Privacy and personal previews

- No cookies, custom visitor identifiers, email addresses, raw-IP logging,
  session replay or heatmaps are added by this homepage integration.
- Umami processes IP addresses for requests/derived visitor metrics, but its
  standard analytics do not persist raw IP addresses. A self-hosted reverse proxy
  or hosting provider may separately keep access logs; configure those privately
  and review retention. Nothing writes visitor logs to the repository.
- Payload URLs contain only the page path. Referrers contain only the origin.
  Query parameters (including UTM campaigns) and anchors are intentionally omitted.
- Browser Do Not Track, Global Privacy Control and Umami's `umami.disabled`
  exclusion are respected before loading the third-party tracker.
- The footer Privacy disclosure appears only when valid analytics configuration
  is enabled on the public hostname. Its checkbox stops collection immediately
  and saves the opt-out locally. If browser storage is blocked, that choice lasts
  for the current document only. The tracker has automatic tracking disabled,
  so opting out also prevents subsequent custom requests.
- To exclude your own live visits, uncheck Allow analytics in the footer. Local
  previews already do not count. Re-enable it only when intentionally testing.
- Cookieless tracking does not guarantee compliance in every jurisdiction. Review
  the provider's processing terms and applicable consent requirements before
  enabling; add prior consent if required for your audience.

## Official documentation

- https://docs.umami.is/docs/add-a-website
- https://docs.umami.is/docs/collect-data
- https://docs.umami.is/docs/tracker-functions
- https://docs.umami.is/docs/tracker-configuration
- https://docs.umami.is/docs/exclude-my-own-visits
