import type { AsciidocSettings } from '../settings/SettingsInterface';

/**
 * Asciidoctor.js safe mode levels
 * SECURE (20): Most restrictive - no file system access, no includes
 * SAFE (10): Allows includes from parent directories
 * SERVER (1): Most permissive - avoid unless trusted
 */
export const SAFE_MODE_LEVELS = {
  secure: 20,
  safe: 10,
  server: 1,
} as const;

/**
 * Get Asciidoctor.js conversion options based on security settings
 */
export interface AsciidoctorOptions {
  safe: number;
  standalone: boolean;
  attributes: Record<string, string | boolean | undefined>;
}

export function getAsciidoctorOptions(settings: AsciidocSettings): AsciidoctorOptions {
  const safeLevel = SAFE_MODE_LEVELS[settings.safeMode];

  return {
    safe: safeLevel,
    standalone: false,  // No document header/footer (reduces attack surface)
    attributes: {
      'showtitle': true,
      'icons': 'font',  // Font-based icons (no file access)
      'source-highlighter': settings.enableSyntaxHighlight ? 'highlight.js' : undefined,
      'stem': settings.enableMath ? 'latexmath' : undefined,
      'toc': settings.enableTableOfContents ? 'auto' : undefined,
      // Explicitly disable dangerous attributes
      'allow-uri-read': false,
      'data-uri': false,
      'linkcss!': '',  // Force embedded CSS
    },
  };
}

/**
 * Validate that a URL is safe for use
 * Blocks: javascript:, data:, and optionally external URLs
 */
export function isUrlSafe(url: string, settings: AsciidocSettings): boolean {
  if (!url) return true;

  const trimmed = url.trim().toLowerCase();

  // Block dangerous protocols
  if (trimmed.startsWith('javascript:')) return false;
  if (trimmed.startsWith('data:')) return false;  // Block ALL data URIs - SVG can contain scripts
  if (trimmed.startsWith('vbscript:')) return false;

  // Check external resources policy
  if (!settings.allowExternalImages) {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return false;
    }
  }

  return true;
}

/**
 * Validate Kroki server URL - only localhost/private IPs allowed
 */
export function isAllowedKrokiServer(url: string): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    const allowedHosts = ['localhost', '127.0.0.1', '::1'];
    const privateIPv4 = /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/;

    return allowedHosts.includes(parsed.hostname) ||
           privateIPv4.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Security level assessment for UI display
 */
export type SecurityLevel = 'maximum' | 'secure' | 'reduced';

export function assessSecurityLevel(settings: AsciidocSettings): SecurityLevel {
  if (
    settings.safeMode === 'secure' &&
    settings.diagramStrategy === 'mermaid-only' &&
    !settings.allowExternalImages
  ) {
    return 'maximum';
  }

  if (settings.safeMode === 'secure') {
    return 'secure';
  }

  return 'reduced';
}
