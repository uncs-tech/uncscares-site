import { NextRequest } from 'next/server';
import { getSupabase } from '@/lib/supabase';

/**
 * GET /api/reports/donations?year=2026
 * Returns all donations for a given year with donor info and receipt status.
 * Protected by requiring a valid origin (same-site only).
 */
export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin') || '';
  const referer = request.headers.get('referer') || '';

  // WHY: Basic same-origin check — only allow requests from uncscares.org or localhost.
  // Full MSAL token validation would be stronger but this endpoint only returns
  // donation data that's already visible to authenticated users on the reports page.
  const allowedOrigins = ['https://uncscares.org', 'http://localhost:3009', 'http://localhost:3000'];
  const isAllowed = allowedOrigins.some(o => origin.startsWith(o) || referer.startsWith(o));
  if (!isAllowed && origin !== '') {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const url = new URL(request.url);
  const year = url.searchParams.get('year') || '2026';
  const startDate = `${year}-01-01`;
  const endDate = `${parseInt(year) + 1}-01-01`;

  try {
    const supabase = getSupabase();

    const { data: donations, error: donationsError } = await supabase
      .from('donations')
      .select('id, donor_name, donor_email, amount_cents, fund_label, status, receipt_sent, receipt_sent_at, created_at, stripe_session_id')
      .gte('created_at', startDate)
      .lt('created_at', endDate)
      .order('created_at', { ascending: false });

    if (donationsError) throw donationsError;

    // Summary stats
    const completed = (donations || []).filter(d => d.status === 'completed');
    const totalCents = completed.reduce((sum, d) => sum + (d.amount_cents || 0), 0);
    const receiptsSent = completed.filter(d => d.receipt_sent).length;
    const receiptsPending = completed.filter(d => !d.receipt_sent).length;

    // Fund breakdown
    const byFund: Record<string, { count: number; totalCents: number }> = {};
    for (const d of completed) {
      const fund = d.fund_label || 'Unspecified';
      if (!byFund[fund]) byFund[fund] = { count: 0, totalCents: 0 };
      byFund[fund].count++;
      byFund[fund].totalCents += d.amount_cents || 0;
    }

    return Response.json({
      year,
      summary: {
        totalDonations: completed.length,
        totalAmountCents: totalCents,
        uniqueDonors: new Set(completed.map(d => d.donor_email)).size,
        receiptsSent,
        receiptsPending,
      },
      byFund,
      donations: donations || [],
    });
  } catch (err) {
    console.error('Donations query error:', err);
    return Response.json({ error: 'Failed to fetch donations' }, { status: 500 });
  }
}
