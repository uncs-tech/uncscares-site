import { NextRequest } from 'next/server';
import { getSupabase } from '@/lib/supabase';
import { sendDonationReceipt } from '@/lib/email';

/**
 * POST /api/receipts/send-batch
 * Sends tax receipts for all completed donations where receipt_sent = false.
 * Optional body: { donationIds: string[] } to send for specific donations only.
 *
 * WHY: Batch endpoint instead of per-donation — allows the dashboard to trigger
 * all pending receipts with one click while reporting per-item results.
 */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin') || '';
  const referer = request.headers.get('referer') || '';

  const allowedOrigins = ['https://uncscares.org', 'http://localhost:3009', 'http://localhost:3000'];
  const isAllowed = allowedOrigins.some(o => origin.startsWith(o) || referer.startsWith(o));
  if (!isAllowed && origin !== '') {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const donationIds: string[] | undefined = body.donationIds;

    const supabase = getSupabase();

    // Fetch unsent receipts
    let query = supabase
      .from('donations')
      .select('id, donor_name, donor_email, amount_cents, fund_label, stripe_session_id, created_at')
      .eq('status', 'completed')
      .eq('receipt_sent', false);

    if (donationIds && donationIds.length > 0) {
      query = query.in('id', donationIds);
    }

    const { data: donations, error: fetchError } = await query
      .order('created_at', { ascending: true })
      .limit(50); // WHY: Cap at 50 per batch to avoid Resend rate limits (100/day on free tier)

    if (fetchError) throw fetchError;

    if (!donations || donations.length === 0) {
      return Response.json({ sent: 0, failed: 0, results: [], message: 'No pending receipts' });
    }

    const results: Array<{
      id: string;
      donor: string;
      email: string;
      amount: number;
      success: boolean;
      error?: string;
    }> = [];

    let sent = 0;
    let failed = 0;

    for (const donation of donations) {
      // WHY: 200ms delay between sends to respect Resend rate limits
      if (results.length > 0) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }

      const result = await sendDonationReceipt({
        to: donation.donor_email,
        donorName: donation.donor_name,
        amountCents: donation.amount_cents,
        fundLabel: donation.fund_label || 'General Fund',
        stripeSessionId: donation.stripe_session_id,
        donatedAt: donation.created_at,
      });

      if (result.success) {
        // Mark as sent in Supabase
        await supabase
          .from('donations')
          .update({ receipt_sent: true, receipt_sent_at: new Date().toISOString() })
          .eq('id', donation.id);

        sent++;
        results.push({
          id: donation.id,
          donor: donation.donor_name || 'Anonymous',
          email: donation.donor_email,
          amount: donation.amount_cents,
          success: true,
        });
      } else {
        failed++;
        results.push({
          id: donation.id,
          donor: donation.donor_name || 'Anonymous',
          email: donation.donor_email,
          amount: donation.amount_cents,
          success: false,
          error: result.error,
        });
      }
    }

    return Response.json({ sent, failed, results });
  } catch (err) {
    console.error('Batch receipt error:', err);
    return Response.json({ error: 'Failed to process receipts' }, { status: 500 });
  }
}
