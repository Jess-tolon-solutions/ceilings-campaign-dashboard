// GET /api/mail-decisions - Get mail drops needing decision
// PATCH /api/mail-decisions - Update a mail drop decision

interface Env {
  DB: D1Database;
}

interface Data extends Record<string, unknown> {
  userEmail: string;
}

interface MailDropRow {
  id: number;
  arm: string;
  business_name: string;
  address: string;
  county: string;
  status: string;
  notes: string | null;
  decided_by: string | null;
  decided_at: string | null;
}

export const onRequestGet: PagesFunction<Env, string, Data> = async (context) => {
  const { env, request } = context;
  const url = new URL(request.url);
  const status = url.searchParams.get('status') || 'needs_decision';

  try {
    const result = await env.DB.prepare(`
      SELECT id, arm, business_name, address, county, status, notes, decided_by, decided_at
      FROM mail_drops
      WHERE status = ?
      ORDER BY business_name
    `).bind(status).all<MailDropRow>();

    // Also get counts for all statuses
    const countsResult = await env.DB.prepare(`
      SELECT status, COUNT(*) as count
      FROM mail_drops
      WHERE status IN ('needs_decision', 'mailing', 'skipped')
      GROUP BY status
    `).all<{ status: string; count: number }>();

    const counts: Record<string, number> = {
      needs_decision: 0,
      mailing: 0,
      skipped: 0
    };

    for (const row of countsResult.results || []) {
      counts[row.status] = row.count;
    }

    return new Response(JSON.stringify({
      drops: result.results || [],
      counts
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Failed to load mail decisions:', error);
    return new Response(JSON.stringify({ error: 'Failed to load mail decisions' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

export const onRequestPatch: PagesFunction<Env, string, Data> = async (context) => {
  const { env, request, data } = context;

  try {
    const body = await request.json() as {
      id: number;
      status: 'mailing' | 'skipped';
      note?: string;
    };

    if (!body.id || !body.status) {
      return new Response(JSON.stringify({ error: 'id and status are required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!['mailing', 'skipped'].includes(body.status)) {
      return new Response(JSON.stringify({ error: 'status must be mailing or skipped' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // Update the mail drop
    const updateFields = ['status = ?', 'decided_by = ?', 'decided_at = datetime("now")'];
    const bindValues: (string | number)[] = [body.status, data.userEmail];

    // If a note is provided, update it
    if (body.note !== undefined) {
      updateFields.push('notes = ?');
      bindValues.push(body.note);
    }

    bindValues.push(body.id);

    await env.DB.prepare(`
      UPDATE mail_drops
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `).bind(...bindValues).run();

    // Log the action
    await env.DB.prepare(`
      INSERT INTO audit_log (actor, action, entity, entity_id, payload)
      VALUES (?, ?, ?, ?, ?)
    `).bind(
      data.userEmail,
      'mail_decision',
      'mail_drops',
      body.id,
      JSON.stringify({ status: body.status, note: body.note })
    ).run();

    // Return updated counts
    const countsResult = await env.DB.prepare(`
      SELECT status, COUNT(*) as count
      FROM mail_drops
      WHERE status IN ('needs_decision', 'mailing', 'skipped')
      GROUP BY status
    `).all<{ status: string; count: number }>();

    const counts: Record<string, number> = {
      needs_decision: 0,
      mailing: 0,
      skipped: 0
    };

    for (const row of countsResult.results || []) {
      counts[row.status] = row.count;
    }

    return new Response(JSON.stringify({
      success: true,
      counts
    }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Failed to update mail decision:', error);
    return new Response(JSON.stringify({ error: 'Failed to update mail decision' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
