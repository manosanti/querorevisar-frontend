// Build-time configuration of the landing. Env vars come from apps/landing/.env (copy of env/landing.env.example)
// or from the CI environment; the schema and defaults are in astro.config.ts.
import {
  PUBLIC_APP_URL,
  PUBLIC_GOOGLE_LOGIN,
  PUBLIC_POSTHOG_HOST,
  PUBLIC_POSTHOG_KEY,
  PUBLIC_SELLER_ADDRESS,
  PUBLIC_SELLER_DOCUMENT,
  PUBLIC_SELLER_EMAIL,
  PUBLIC_SELLER_NAME,
} from 'astro:env/client';
import { readSeller } from './lib/seller';

export const APP_URL = PUBLIC_APP_URL;
export const POSTHOG_KEY = PUBLIC_POSTHOG_KEY;
export const POSTHOG_HOST = PUBLIC_POSTHOG_HOST;

/** Who sells, shown in the footer and in /privacidade and /termos; null until the SELLER_* variables are set. */
export const SELLER = readSeller({
  PUBLIC_SELLER_NAME,
  PUBLIC_SELLER_DOCUMENT,
  PUBLIC_SELLER_ADDRESS,
  PUBLIC_SELLER_EMAIL,
});

/**
 * Feature switches for prototype elements that depend on owner decisions (PENDENCIAS.md).
 * - appleLogin: mirrors the app flag `apple_login` (off, decision D07). The prototype shows an Apple button.
 * - googleLogin: off until the Google provider exists in Supabase (GOOGLE_LOGIN in the deploys).
 * - annualBilling: the Mensal/Anual toggle; the annual plan exists in the API (docs/domain.md, decided 26/11/2026).
 */
export const FEATURES = {
  appleLogin: false,
  googleLogin: PUBLIC_GOOGLE_LOGIN !== 'off',
  annualBilling: true,
} as const;
