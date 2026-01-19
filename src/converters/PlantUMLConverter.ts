import type { AsciidocSettings } from '../settings/SettingsInterface';
import { isAllowedKrokiServer } from '../security/SecurityConfig';

/**
 * PlantUML converter via self-hosted Kroki
 * Only allows connections to localhost/private network servers
 */
export class PlantUMLConverter {
  private settings: AsciidocSettings;

  constructor(settings: AsciidocSettings) {
    this.settings = settings;
  }

  updateSettings(settings: AsciidocSettings): void {
    this.settings = settings;
  }

  /**
   * Check if PlantUML rendering is enabled and configured
   */
  isEnabled(): boolean {
    return (
      this.settings.diagramStrategy === 'self-hosted-kroki' &&
      !!this.settings.krokiServerUrl &&
      isAllowedKrokiServer(this.settings.krokiServerUrl)
    );
  }

  /**
   * Render PlantUML code to SVG via Kroki
   */
  async render(code: string): Promise<string> {
    if (!this.isEnabled()) {
      return this.renderDisabledPlaceholder(code);
    }

    // Validate server URL again (defense in depth)
    if (!isAllowedKrokiServer(this.settings.krokiServerUrl)) {
      return this.renderSecurityError('Kroki server URL is not in allowed list (localhost/private network only)');
    }

    try {
      const response = await fetch(`${this.settings.krokiServerUrl}/plantuml/svg`, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
        },
        body: code,
      });

      if (!response.ok) {
        throw new Error(`Kroki server error: ${response.status} ${response.statusText}`);
      }

      const svg = await response.text();
      return svg;
    } catch (error) {
      console.error('PlantUML render error:', error);
      return this.renderError(error instanceof Error ? error.message : 'Unknown error', code);
    }
  }

  /**
   * Render placeholder when PlantUML is disabled
   */
  private renderDisabledPlaceholder(code: string): string {
    const escapedCode = this.escapeHtml(code);
    return `<div class="plantuml-disabled">
      <div class="plantuml-notice">
        <span class="plantuml-notice-icon">Info</span>
        PlantUML rendering requires self-hosted Kroki server
      </div>
      <details class="plantuml-source">
        <summary>View PlantUML Source</summary>
        <pre><code class="language-plantuml">${escapedCode}</code></pre>
      </details>
    </div>`;
  }

  /**
   * Render security error message
   */
  private renderSecurityError(message: string): string {
    const escapedMessage = this.escapeHtml(message);
    return `<div class="plantuml-security-error">
      <div class="plantuml-security-icon">Security</div>
      <div class="plantuml-security-message">${escapedMessage}</div>
    </div>`;
  }

  /**
   * Render error with fallback to source code
   */
  private renderError(message: string, code: string): string {
    const escapedMessage = this.escapeHtml(message);
    const escapedCode = this.escapeHtml(code);
    return `<div class="plantuml-error">
      <div class="plantuml-error-title">PlantUML Error</div>
      <div class="plantuml-error-message">${escapedMessage}</div>
      <details class="plantuml-source">
        <summary>View Source</summary>
        <pre><code class="language-plantuml">${escapedCode}</code></pre>
      </details>
    </div>`;
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
