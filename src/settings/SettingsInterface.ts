/**
 * Plugin settings interface with secure defaults
 */
export interface AsciidocSettings {
  // Security - SECURE by default
  safeMode: 'secure' | 'safe';

  // Diagram rendering strategy
  diagramStrategy: 'disabled' | 'mermaid-only' | 'self-hosted-kroki';
  krokiServerUrl: string;

  // Feature toggles
  enableMath: boolean;
  enableSyntaxHighlight: boolean;
  enableTableOfContents: boolean;

  // External resource policy (restrictive by default)
  allowExternalImages: boolean;
  allowExternalLinks: boolean;

  // Display
  theme: 'obsidian-native' | 'asciidoctor' | 'default';
  fontSize: number;
}

/**
 * Secure defaults - maximum restrictions out of the box
 */
export const DEFAULT_SETTINGS: AsciidocSettings = {
  safeMode: 'secure',
  diagramStrategy: 'mermaid-only',
  krokiServerUrl: '',
  enableMath: true,
  enableSyntaxHighlight: true,
  enableTableOfContents: true,
  allowExternalImages: false,  // Privacy protection
  allowExternalLinks: true,
  theme: 'obsidian-native',
  fontSize: 16,
};

/**
 * View type constant
 */
export const ASCIIDOC_VIEW_TYPE = 'asciidoc-view';

/**
 * Supported file extensions
 */
export const ASCIIDOC_EXTENSIONS = ['adoc', 'asciidoc', 'asc'];
