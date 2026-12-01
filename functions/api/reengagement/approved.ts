// GET /api/reengagement/approved - List approved contacts for export
// Auth: Cloudflare Access JWT (user or service token)
// Returns: email, client_names, segment, email_version, approved_at, approved_by

interface Env {
  DB: D1Database;
}

interface ApprovedContact {
  email: string;
  client_names: string;
  segment: string;
  email_version: string;
  approved_at: string | null;
  approved_by: string | null;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const { env } = context;

  try {
    const result = await env.DB.prepare(`
      SELECT
        email,
        client_names,
        segment,
        email_version,
        approved_at,
        approved_by
      FROM reengagement_contacts
      WHERE status = 'approved'
      ORDER BY email_version, approved_at DESC
    `).all<ApprovedContact>();

    // Parse client_names JSON for each contact
    const contacts = (result.results || []).map(c => ({
      email: c.email,
      client_names: JSON.parse(c.client_names || '[]'),
      segment: c.segment,
      email_version: c.email_version,
      approved_at: c.approved_at,
      approved_by: c.approved_by
    }));

    return new Response(JSON.stringify({
      count: contacts.length,
      contacts
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Failed to fetch approved contacts:', error);
    return new Response(JSON.stringify({ error: 'Failed to fetch approved contacts' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
