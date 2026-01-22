import DOMPurify, { Config } from 'dompurify';
import type { AsciidocSettings } from '../settings/SettingsInterface';
import { isUrlSafe } from '../security/SecurityConfig';

/**
 * DOMPurify-based HTML sanitization layer
 * Critical security component - sanitizes ALL Asciidoctor output before DOM insertion
 */
export class SanitizationLayer {
  private settings: AsciidocSettings;

  constructor(settings: AsciidocSettings) {
    this.settings = settings;
    this.configureDOMPurify();
  }

  updateSettings(settings: AsciidocSettings): void {
    this.settings = settings;
  }

  /**
   * Configure DOMPurify hooks for additional security
   */
  private configureDOMPurify(): void {
    // Remove all existing hooks first
    DOMPurify.removeAllHooks();

    // Hook: Sanitize URLs in href/src attributes
    DOMPurify.addHook('afterSanitizeAttributes', (node) => {
      // Force external links to open safely
      if (node.tagName === 'A') {
        const href = node.getAttribute('href') || '';

        // Check URL safety
        if (!isUrlSafe(href, this.settings)) {
          node.removeAttribute('href');
          node.setAttribute('data-blocked-url', 'true');
        } else if (href.startsWith('http://') || href.startsWith('https://')) {
          // External links: add security attributes
          node.setAttribute('target', '_blank');
          node.setAttribute('rel', 'noopener noreferrer');
        }
      }

      // Sanitize image sources
      if (node.tagName === 'IMG') {
        const src = node.getAttribute('src') || '';
        if (!isUrlSafe(src, this.settings)) {
          node.removeAttribute('src');
          node.setAttribute('data-blocked-src', 'true');
          node.setAttribute('alt', '[Image blocked by security policy]');
        }
      }
    });
  }

  /**
   * Sanitize HTML string and return safe DOM fragment
   */
  sanitize(html: string): DocumentFragment {
    const config: Config = {
      // Allowed tags for AsciiDoc output
      ALLOWED_TAGS: [
        // Structure
        'div', 'span', 'p', 'br', 'hr',
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'article', 'section', 'header', 'footer', 'aside', 'nav', 'main',
        // Lists
        'ul', 'ol', 'li', 'dl', 'dt', 'dd',
        // Tables
        'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption', 'colgroup', 'col',
        // Inline
        'a', 'strong', 'em', 'b', 'i', 'u', 's', 'del', 'ins', 'mark', 'sub', 'sup',
        'abbr', 'cite', 'code', 'kbd', 'samp', 'var', 'q', 'dfn', 'time', 'small',
        // Code blocks
        'pre', 'code',
        // Media (restricted)
        'img', 'figure', 'figcaption',
        // AsciiDoc specific
        'details', 'summary', 'blockquote',
        // SVG for diagrams (foreignObject removed - can embed arbitrary HTML/XSS)
        'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
        'text', 'tspan', 'defs', 'use', 'marker', 'clipPath', 'mask',
        'linearGradient', 'radialGradient', 'stop', 'pattern', 'symbol', 'title', 'desc',
      ],

      ALLOWED_ATTR: [
        // Global
        'id', 'class', 'title', 'lang', 'dir', 'role',
        // ARIA accessibility
        'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-hidden',
        'aria-expanded', 'aria-controls', 'aria-selected', 'aria-checked',
        // Data attributes (for semantic markup)
        'data-*',
        // Links
        'href', 'target', 'rel',
        // Images
        'src', 'alt', 'width', 'height', 'loading',
        // Tables
        'colspan', 'rowspan', 'scope', 'headers',
        // SVG presentation
        'd', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
        'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity',
        'viewBox', 'xmlns', 'xmlns:xlink', 'transform', 'opacity',
        'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2',
        'width', 'height', 'points', 'preserveAspectRatio',
        'font-size', 'font-family', 'font-weight', 'font-style',
        'text-anchor', 'dominant-baseline', 'alignment-baseline',
        'marker-start', 'marker-end', 'marker-mid',
        'xlink:href', 'clip-path', 'mask',
        'offset', 'stop-color', 'stop-opacity',
        'gradientUnits', 'gradientTransform', 'spreadMethod',
        'patternUnits', 'patternTransform',
      ],

      // Explicitly forbidden (defense in depth)
      FORBID_TAGS: [
        'script', 'style', 'iframe', 'object', 'embed', 'form',
        'input', 'button', 'select', 'textarea', 'option',
        'link', 'meta', 'base', 'frame', 'frameset',
        'applet', 'audio', 'video', 'source', 'track',
      ],

      FORBID_ATTR: [
        // Event handlers
        'onerror', 'onload', 'onclick', 'onmouseover', 'onmouseout',
        'onmouseenter', 'onmouseleave', 'onmousedown', 'onmouseup',
        'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown',
        'onkeyup', 'onkeypress', 'ondblclick', 'oncontextmenu',
        // Dangerous attributes
        'style',  // Inline styles can be exploited
        'srcdoc', 'formaction', 'action', 'background',
        'dynsrc', 'lowsrc',
      ],

      // URL sanitization regex
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel|obsidian):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,

      // Return settings
      RETURN_DOM_FRAGMENT: true,
      RETURN_DOM: false,

      // Additional hardening
      WHOLE_DOCUMENT: false,
      SANITIZE_DOM: true,
      KEEP_CONTENT: true,
    };

    return DOMPurify.sanitize(html, config) as unknown as DocumentFragment;
  }

  /**
   * Sanitize and return as HTML string (for logging/debugging)
   */
  sanitizeToString(html: string): string {
    const config: Config = {
      ALLOWED_TAGS: ['div', 'span', 'p', 'br', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
        'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'a', 'strong', 'em', 'code', 'pre', 'img', 'blockquote', 'details', 'summary',
        'svg', 'g', 'path', 'rect', 'circle', 'text', 'line'],
      FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'style'],
      RETURN_DOM_FRAGMENT: false,
      RETURN_DOM: false,
    };

    return DOMPurify.sanitize(html, config) as string;
  }
}
