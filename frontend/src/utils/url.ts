const SAFE_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export const safeExternalUrl = (raw?: string | null): string | undefined => {
  if (!raw) return undefined;
  try {
    const url = new URL(raw.trim());
    return SAFE_PROTOCOLS.has(url.protocol) ? url.toString() : undefined;
  } catch {
    return undefined;
  }
};

/** HTTPS profile URL on the given site, including subdomains such as www. */
export const socialProfileUrl = (raw: string | null | undefined, domain: string): string | undefined => {
  const url = safeExternalUrl(raw);
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const site = domain.toLowerCase();
    if (parsed.protocol !== 'https:') return undefined;
    if (host !== site && !host.endsWith(`.${site}`)) return undefined;
    return parsed.toString();
  } catch {
    return undefined;
  }
};
