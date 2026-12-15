import { neon } from '@neondatabase/serverless';

export interface LeadRecord {
  email: string;
  company?: string;
  reportId: string;
  estimatedAnnualSavings: number;
  savingsTier: 'high_savings' | 'standard' | 'already_efficient';
}

let tableInitialized = false;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export async function saveLeadToNeon(lead: LeadRecord): Promise<boolean> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;

  const sql = neon(url);

  if (!tableInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS leads (
        id SERIAL PRIMARY KEY,
        email TEXT NOT NULL,
        company TEXT,
        report_id TEXT NOT NULL,
        estimated_annual_savings NUMERIC(12, 2) NOT NULL DEFAULT 0,
        savings_tier TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    tableInitialized = true;
  }

  await sql`
    INSERT INTO leads (
      email,
      company,
      report_id,
      estimated_annual_savings,
      savings_tier
    )
    VALUES (
      ${lead.email},
      ${lead.company ?? null},
      ${lead.reportId},
      ${lead.estimatedAnnualSavings},
      ${lead.savingsTier}
    )
  `;

  return true;
}
