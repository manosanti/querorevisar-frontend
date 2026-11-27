// Who sells (Decreto 7.962/2013) and who controls the data (LGPD): name, CPF or CNPJ, address and e-mail.
// The values come from build-time variables set in GitHub Actions (SELLER_* in docs/fila-de-lancamento.md, Anexo B),
// never from the repository, which is public. They still show on the published site, as the law requires.

export type SellerEnv = {
  PUBLIC_SELLER_NAME?: string | undefined;
  PUBLIC_SELLER_DOCUMENT?: string | undefined;
  PUBLIC_SELLER_ADDRESS?: string | undefined;
  PUBLIC_SELLER_EMAIL?: string | undefined;
};

export type SellerDocument = { kind: 'CPF' | 'CNPJ'; formatted: string };
export type Seller = { name: string; document: SellerDocument; address: string; email: string };

export const SELLER_FIELDS = [
  'PUBLIC_SELLER_NAME',
  'PUBLIC_SELLER_DOCUMENT',
  'PUBLIC_SELLER_ADDRESS',
  'PUBLIC_SELLER_EMAIL',
] as const;

/** Where the Markdown pages (privacidade, termos) place the seller's identification. */
export const SELLER_MARKER = '%%VENDEDOR%%';

/** Empty values and the `<SEM_TOKEN>` / `<PREENCHER>` placeholders count as missing. */
const present = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== '' && !value.trim().startsWith('<');

/** CPF (11 digits) or CNPJ (14 characters; the first 12 may be letters since the alphanumeric CNPJ of 2026). */
export function formatDocument(raw: string): SellerDocument | null {
  const v = raw.toUpperCase().replace(/[\s./-]/g, '');
  if (/^\d{11}$/.test(v)) {
    return { kind: 'CPF', formatted: `${v.slice(0, 3)}.${v.slice(3, 6)}.${v.slice(6, 9)}-${v.slice(9)}` };
  }
  if (/^[0-9A-Z]{12}\d{2}$/.test(v)) {
    return {
      kind: 'CNPJ',
      formatted: `${v.slice(0, 2)}.${v.slice(2, 5)}.${v.slice(5, 8)}/${v.slice(8, 12)}-${v.slice(12)}`,
    };
  }
  return null;
}

/** Names of the variables that are missing or invalid (empty list when the seller is complete). */
export function missingSellerFields(env: SellerEnv): string[] {
  const missing: string[] = SELLER_FIELDS.filter(name => !present(env[name]));
  const document = env.PUBLIC_SELLER_DOCUMENT;
  if (present(document) && !formatDocument(document)) {
    missing.push('PUBLIC_SELLER_DOCUMENT (CPF com 11 dígitos ou CNPJ com 14 caracteres)');
  }
  return missing;
}

export function readSeller(env: SellerEnv): Seller | null {
  const name = env.PUBLIC_SELLER_NAME;
  const rawDocument = env.PUBLIC_SELLER_DOCUMENT;
  const address = env.PUBLIC_SELLER_ADDRESS;
  const email = env.PUBLIC_SELLER_EMAIL;
  if (!present(name) || !present(rawDocument) || !present(address) || !present(email)) return null;
  const document = formatDocument(rawDocument);
  return document ? { name: name.trim(), document, address: address.trim(), email: email.trim() } : null;
}

/** "Nome · CPF 000.000.000-00 · Endereço · e-mail" */
export const sellerText = (seller: Seller): string =>
  `${seller.name} · ${seller.document.kind} ${seller.document.formatted} · ${seller.address} · ${seller.email}`;

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Replaces the marker in rendered Markdown with the seller's identification, or a `<PREENCHER>` notice without it. */
export function fillSeller(html: string, seller: Seller | null): string {
  const value = seller
    ? escapeHtml(sellerText(seller))
    : '<code>&lt;PREENCHER: identificação de quem vende (variáveis SELLER_* do deploy)&gt;</code>';
  return html.replaceAll(SELLER_MARKER, value);
}
