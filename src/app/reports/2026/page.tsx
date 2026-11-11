'use client';

import { useEffect, useState, useCallback } from 'react';
import { useMsal } from '@azure/msal-react';

interface Donation {
  id: string;
  donor_name: string | null;
  donor_email: string;
  amount_cents: number;
  fund_label: string | null;
  status: string;
  receipt_sent: boolean;
  receipt_sent_at: string | null;
  created_at: string;
  stripe_session_id: string;
}

interface DonationsData {
  year: string;
  summary: {
    totalDonations: number;
    totalAmountCents: number;
    uniqueDonors: number;
    receiptsSent: number;
    receiptsPending: number;
  };
  byFund: Record<string, { count: number; totalCents: number }>;
  donations: Donation[];
}

interface BatchResult {
  sent: number;
  failed: number;
  results: Array<{
    id: string;
    donor: string;
    email: string;
    amount: number;
    success: boolean;
    error?: string;
  }>;
}

function formatCurrency(cents: number): string {
  return (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function DonationsReport() {
  const { accounts } = useMsal();
  const user = accounts[0];

  const [data, setData] = useState<DonationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchResult | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch('/api/reports/donations?year=2026');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSendAll = async () => {
    if (!confirm('Send tax receipts to all donors who haven\'t received one yet?')) return;
    setSending(true);
    setBatchResult(null);
    try {
      const res = await fetch('/api/receipts/send-batch', { method: 'POST' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result: BatchResult = await res.json();
      setBatchResult(result);
      // Refresh data to show updated receipt status
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setSending(false);
    }
  };

  const handleSendOne = async (donationId: string) => {
    setSending(true);
    setBatchResult(null);
    try {
      const res = await fetch('/api/receipts/send-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ donationIds: [donationId] }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result: BatchResult = await res.json();
      setBatchResult(result);
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Send failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* Header bar */}
      <header className="bg-[#0c4a5e] text-white px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-wide">UNCS Cares Foundation</h1>
          <p className="text-xs text-white/50 uppercase tracking-widest">Donation Reports &mdash; 2026</p>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm text-white/60">{user?.name || user?.username}</span>
          <a href="/" className="text-xs text-white/40 hover:text-white/70 transition-colors">
            &larr; Public Site
          </a>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {loading && (
          <div className="text-center py-20 text-slate-400 animate-pulse">Loading donations...</div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
            <button onClick={fetchData} className="ml-4 underline text-sm">Retry</button>
          </div>
        )}

        {data && !loading && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              <SummaryCard
                label="Total Raised"
                value={formatCurrency(data.summary.totalAmountCents)}
                accent
              />
              <SummaryCard
                label="Donations"
                value={data.summary.totalDonations.toString()}
              />
              <SummaryCard
                label="Unique Donors"
                value={data.summary.uniqueDonors.toString()}
              />
              <SummaryCard
                label="Receipts Sent"
                value={data.summary.receiptsSent.toString()}
                good={data.summary.receiptsSent > 0}
              />
              <SummaryCard
                label="Receipts Pending"
                value={data.summary.receiptsPending.toString()}
                warn={data.summary.receiptsPending > 0}
              />
            </div>

            {/* Fund Breakdown */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">By Fund</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {Object.entries(data.byFund).map(([fund, stats]) => (
                  <div key={fund} className="flex items-center justify-between bg-slate-50 rounded-lg px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-slate-700">{fund}</p>
                      <p className="text-xs text-slate-400">{stats.count} donation{stats.count !== 1 ? 's' : ''}</p>
                    </div>
                    <p className="text-lg font-semibold text-[#14617f]">{formatCurrency(stats.totalCents)}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Batch Send Controls */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Tax Receipts</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {data.summary.receiptsPending > 0
                      ? `${data.summary.receiptsPending} donor${data.summary.receiptsPending !== 1 ? 's' : ''} haven't received a receipt yet`
                      : 'All receipts have been sent'}
                  </p>
                </div>
                {data.summary.receiptsPending > 0 && (
                  <button
                    onClick={handleSendAll}
                    disabled={sending}
                    className="px-5 py-2.5 bg-[#14617f] hover:bg-[#0c4a5e] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? 'Sending...' : `Send All ${data.summary.receiptsPending} Receipts`}
                  </button>
                )}
              </div>

              {/* Batch Result */}
              {batchResult && (
                <div className="mt-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-sm font-medium text-slate-700 mb-2">
                    Sent: <span className="text-emerald-600">{batchResult.sent}</span>
                    {batchResult.failed > 0 && (
                      <> &middot; Failed: <span className="text-red-600">{batchResult.failed}</span></>
                    )}
                  </p>
                  <div className="space-y-1">
                    {batchResult.results.map((r) => (
                      <div key={r.id} className="flex items-center gap-2 text-xs">
                        <span className={r.success ? 'text-emerald-500' : 'text-red-500'}>
                          {r.success ? '\u2713' : '\u2717'}
                        </span>
                        <span className="text-slate-600">{r.donor}</span>
                        <span className="text-slate-400">{r.email}</span>
                        <span className="text-slate-500">{formatCurrency(r.amount)}</span>
                        {r.error && <span className="text-red-400 truncate max-w-xs">{r.error}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Donations Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">All Donations</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-xs text-slate-500 uppercase tracking-wider">
                      <th className="px-6 py-3 font-medium">Date</th>
                      <th className="px-6 py-3 font-medium">Donor</th>
                      <th className="px-6 py-3 font-medium">Email</th>
                      <th className="px-6 py-3 font-medium text-right">Amount</th>
                      <th className="px-6 py-3 font-medium">Fund</th>
                      <th className="px-6 py-3 font-medium">Receipt</th>
                      <th className="px-6 py-3 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.donations.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3 text-slate-600 whitespace-nowrap">{formatDate(d.created_at)}</td>
                        <td className="px-6 py-3 text-slate-800 font-medium">{d.donor_name || 'Anonymous'}</td>
                        <td className="px-6 py-3 text-slate-500 text-xs">{d.donor_email}</td>
                        <td className="px-6 py-3 text-right font-semibold text-[#14617f]">
                          {formatCurrency(d.amount_cents)}
                        </td>
                        <td className="px-6 py-3">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-teal-50 text-teal-700">
                            {d.fund_label || 'Unspecified'}
                          </span>
                        </td>
                        <td className="px-6 py-3">
                          {d.receipt_sent ? (
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-600">
                              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />
                              Sent {d.receipt_sent_at ? formatDateTime(d.receipt_sent_at) : ''}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-amber-600">
                              <span className="w-1.5 h-1.5 bg-amber-400 rounded-full" />
                              Pending
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-3">
                          {!d.receipt_sent && d.status === 'completed' && (
                            <button
                              onClick={() => handleSendOne(d.id)}
                              disabled={sending}
                              className="text-xs text-[#14617f] hover:text-[#0c4a5e] font-medium disabled:opacity-50"
                            >
                              Send
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {data.donations.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                          No donations recorded for 2026
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Receipt Template Preview */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mt-8">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Receipt Template Preview</h2>
                <p className="text-xs text-slate-400 mt-1">This is what donors receive when a receipt is sent</p>
              </div>
              <div className="p-6 bg-[#f4f4f4]">
                <div className="max-w-[600px] mx-auto bg-white rounded-lg overflow-hidden shadow-sm" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
                  {/* Header */}
                  <div className="bg-[#14617f] px-10 py-8 text-center">
                    <img
                      src="/images/logo/uncs-25-years.png"
                      alt="UNCS — Celebrating 25 Years"
                      className="mx-auto mb-4"
                      style={{ maxWidth: 140 }}
                    />
                    <h3 className="text-white text-xl font-bold tracking-wide m-0">UNCS Cares Foundation</h3>
                    <p className="text-[#d4a843] text-xs font-semibold uppercase tracking-widest mt-2">Donation Receipt</p>
                  </div>

                  {/* Body */}
                  <div className="px-10 py-10">
                    <p className="text-[#333] text-base leading-relaxed mb-5">Dear [Donor Name],</p>
                    <p className="text-[#333] text-base leading-relaxed mb-6">
                      Thank you for your generous donation to the <strong>[Fund Name]</strong>.
                      Your support makes a real difference for families in our community.
                    </p>

                    {/* Receipt Table */}
                    <table className="w-full border border-[#e5e5e5] rounded-md overflow-hidden mb-7">
                      <tbody>
                        <tr className="bg-[#f9fafb]">
                          <td className="px-4 py-3 text-[#666] text-sm border-b border-[#e5e5e5]">Date</td>
                          <td className="px-4 py-3 text-[#333] text-sm border-b border-[#e5e5e5] text-right">November 10, 2026</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-[#666] text-sm border-b border-[#e5e5e5]">Amount</td>
                          <td className="px-4 py-3 text-[#14617f] text-lg font-bold border-b border-[#e5e5e5] text-right">$250.00</td>
                        </tr>
                        <tr className="bg-[#f9fafb]">
                          <td className="px-4 py-3 text-[#666] text-sm border-b border-[#e5e5e5]">Fund</td>
                          <td className="px-4 py-3 text-[#333] text-sm border-b border-[#e5e5e5] text-right">Holiday Bicycle Drive</td>
                        </tr>
                        <tr>
                          <td className="px-4 py-3 text-[#666] text-sm border-b border-[#e5e5e5]">Payment Method</td>
                          <td className="px-4 py-3 text-[#333] text-sm border-b border-[#e5e5e5] text-right">Credit/Debit Card</td>
                        </tr>
                        <tr className="bg-[#f9fafb]">
                          <td className="px-4 py-3 text-[#666] text-sm">Reference</td>
                          <td className="px-4 py-3 text-[#333] text-sm text-right font-mono">A1B2C3D4</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* IRS Tax Language */}
                    <div className="bg-[#f9fafb] border-l-4 border-[#d4a843] px-5 py-4 rounded-r mb-7">
                      <p className="text-[#555] text-xs leading-relaxed m-0">
                        UNCS Cares Foundation is a tax-exempt organization under Section 501(c)(3)
                        of the Internal Revenue Code. <strong>EIN: 84-4044721.</strong> No goods or
                        services were provided in exchange for this contribution. Please retain this
                        receipt for your tax records.
                      </p>
                    </div>

                    <p className="text-[#333] text-base leading-relaxed m-0">
                      With gratitude,<br />
                      <strong>The UNCS Cares Foundation Team</strong>
                    </p>
                  </div>

                  {/* Footer */}
                  <div className="bg-[#f9fafb] border-t border-[#e5e5e5] px-10 py-6 text-center">
                    <p className="text-[#999] text-xs m-0 mb-1">
                      UNCS Cares Foundation &bull; 501(c)(3) Nonprofit &bull; Celebrating 25 Years
                    </p>
                    <p className="text-[#999] text-xs m-0 mb-1">
                      1471 NE 26th St, 2nd Floor, Fort Lauderdale, FL 33305
                    </p>
                    <p className="text-[#999] text-xs m-0">
                      <span className="text-[#14617f]">support@uncscares.org</span> &bull; (954) 524-3325
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <p className="text-center text-xs text-slate-400 mt-8 pb-8">
              UNCS Cares Foundation &bull; EIN 84-4044721 &bull; Data source: Supabase donations table
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, accent, good, warn }: {
  label: string;
  value: string;
  accent?: boolean;
  good?: boolean;
  warn?: boolean;
}) {
  let valueColor = 'text-slate-800';
  if (accent) valueColor = 'text-[#14617f]';
  if (good) valueColor = 'text-emerald-600';
  if (warn) valueColor = 'text-amber-600';

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">{label}</p>
      <p className={`text-2xl font-bold ${valueColor}`}>{value}</p>
    </div>
  );
}
