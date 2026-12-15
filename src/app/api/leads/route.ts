import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isDatabaseConfigured, saveLeadToNeon } from '@/lib/db';

const LeadSchema = z.object({
  email: z.string().trim().email('Please enter a valid work email address.'),
  company: z.string().trim().max(100).optional(),
  reportId: z.string().max(4000).optional(),
  estimatedAnnualSavings: z.number().min(0).max(1_000_000_000),
  savingsTier: z.enum(['high_savings', 'already_efficient', 'standard']),
});

interface StoredLead {
  email: string;
  company?: string;
  reportId?: string;
  estimatedAnnualSavings: number;
  savingsTier: string;
  createdAt: string;
}

const recentLeads: StoredLead[] = [];
const ipLeadHits = new Map<string, number[]>();

export async function POST(req: NextRequest) {
  const forwarded = req.headers.get('x-forwarded-for');
  const ip = forwarded ? forwarded.split(',')[0].trim() : 'local-dev';
  const now = Date.now();
  const hits = (ipLeadHits.get(ip) ?? []).filter((ts) => now - ts < 60 * 60 * 1000);

  if (hits.length >= 10) {
    return NextResponse.json(
      { error: 'Too many submissions. Please try again later.' },
      { status: 429 }
    );
  }
  hits.push(now);
  ipLeadHits.set(ip, hits);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = LeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid lead details.' },
      { status: 400 }
    );
  }

  const lead: StoredLead = {
    ...parsed.data,
    createdAt: new Date().toISOString(),
  };

  let persisted = false;
  if (isDatabaseConfigured()) {
    try {
      persisted = await saveLeadToNeon({
        email: parsed.data.email,
        company: parsed.data.company,
        reportId: parsed.data.reportId ?? 'in-app',
        estimatedAnnualSavings: parsed.data.estimatedAnnualSavings,
        savingsTier: parsed.data.savingsTier,
      });
    } catch (error) {
      console.error('Failed to persist lead to Neon Postgres, falling back to memory:', error);
      persisted = false;
    }
  }

  if (!persisted) {
    recentLeads.push(lead);
    if (recentLeads.length > 500) {
      recentLeads.shift();
    }
  }

  // Optional Resend email delivery if RESEND_API_KEY is configured
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL ?? 'PromptBill <reports@meterline.dev>',
          to: [lead.email],
          subject: `Your PromptBill LLM Savings Report ($${lead.estimatedAnnualSavings.toLocaleString()}/yr)`,
          text: `Thanks for running a PromptBill audit!\n\nEstimated Annual Savings: $${lead.estimatedAnnualSavings.toLocaleString()}/yr\nReport Link: ${lead.reportId ? `/report/${lead.reportId}` : 'Generated in-app'}\n\nReply to this email if you'd like Meterline's team to help implement model routing, caching, or committed capacity discounts.`,
        }),
      });
    } catch {
      // Do not block user confirmation if optional email provider fails
    }
  }

  // Optional CRM/Slack webhook if LEAD_WEBHOOK_URL is configured
  const webhookUrl = process.env.LEAD_WEBHOOK_URL;
  if (webhookUrl) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead),
      });
    } catch {
      // Ignore webhook delivery failures
    }
  }

  return NextResponse.json({
    success: true,
    persisted,
    message: 'Saved! Check your inbox for your full optimization checklist.',
  });
}
