# Ceilings R Us Campaign Dashboard

## Branch: redesign

The `redesign` branch contains a full UI rebuild with:
- Sidebar navigation: Overview, SEO, Inspection Data, Campaigns, Monthly Performance
- Responsive layout (sidebar stacks on mobile)
- Design system: Plus Jakarta Sans + Inter, teal gradients (#0e4d5c → #116782 → #18a39a), #5eff00 accent
- Card-based layouts with layered shadows
- Campaigns: Client Re-engagement with round history, Direct Mail as separate view
- Monthly Performance: tabs for SEO/Website/Social with summary bullets
- SEO view: keywords table, service pages cards, content pipeline board

## Deployment Rules

**Deploy only via git push, never `wrangler pages deploy`.**

If a build fails after pushing, stop and report the error to the user. Do not attempt to bypass failed builds with manual deploys.

## Database

- D1 database: `ceilings-db` (ID: 839a4e15-bcd4-414d-b9b3-cdb5090c98c2)
- Run migrations with: `npx wrangler d1 execute ceilings-db --remote --file=migrations/XXXX.sql`

## Admin Access

ADMIN_EMAILS env var controls who can import clients and lock rounds.
Current admins: jess@tolonsolutions.com, jessicatolon@gmail.com

## Ingest Endpoints

All ingest endpoints require Cloudflare Access service token headers:
- `CF-Access-Client-Id`
- `CF-Access-Client-Secret`

POST `/api/ingest/:source` where source is one of:
- `clients` - Client import
- `violations` - Direct mail Arm A (DBPR violations)
- `mail_list_b` - Direct mail Arm B (location-based)
- `gsc` - Google Search Console metrics
- `ga4` - Google Analytics 4 metrics
- `facebook` - Facebook page metrics
- `instagram` - Instagram account metrics
- `linkedin` - LinkedIn metrics (manual entry)
- `seo_keywords` - SEO keyword rankings
- `seo_pages` - SEO page performance
- `call_sheet` - Inspection data call sheet (upserts, preserves dashboard fields)

## Call Sheet Endpoints

- `GET /api/call-sheet` - Dashboard data (weekly assignments, pipeline counts)
- `GET /api/call-sheet/log` - Service token auth, returns touch/status for violations repo
- `PATCH /api/call-sheet/:id` - Update lead status (autosaves, increments touches)

### Call Sheet Rules
- Upsert by dbpr_license + week_start
- Never overwrite: touches, last_touch_at, status, outcome_note, outcome_by
- "Your N this week": touches >= 1, excluding not_interested/closed/do_not_contact, ranked by signal_score
- Weekly limit configurable via WEEKLY_ASSIGNMENTS env var (default: 3)
- Operator: Jonathan
- UI shows "inspection findings" (never "violations")

## Reengagement Endpoints

- `GET /api/reengagement` - List contacts with counts, campaign results
- `PATCH /api/reengagement` - Update contact status (tracks approved_at/approved_by)
- `POST /api/reengagement` - Lock round / update results (admin only)
- `GET /api/reengagement/approved` - Service token allowed, read-only

### Approved Endpoint Contract

`GET /api/reengagement/approved` returns:
```json
{
  "count": 42,
  "contacts": [
    {
      "email": "contact@example.com",
      "client_names": ["Client A", "Client B"],
      "segment": "Last 12 Months",
      "email_version": "recent",
      "approved_at": "2026-11-15T10:30:00Z",
      "approved_by": "jess@tolonsolutions.com"
    }
  ]
}
```
