import Asciidoctor from '@asciidoctor/core';
import type { AsciidocSettings } from '../settings/SettingsInterface';
import { getAsciidoctorOptions } from '../security/SecurityConfig';
import { SanitizationLayer } from './SanitizationLayer';
import { DiagramProcessor } from './DiagramProcessor';

/**
 * Core AsciiDoc rendering orchestrator
 * Implements the 4-layer security model:
 * 1. Asciidoctor.js SECURE mode (input)
 * 2. Attribute filtering (pre-conversion)
 * 3. DOMPurify sanitization (post-conversion)
 * 4. Diagram processing with secure renderers
 */
export class AsciidocRenderer {
  private asciidoctor: ReturnType<typeof Asciidoctor> | null = null;
  private sanitizer: SanitizationLayer;
  private diagramProcessor: DiagramProcessor;
  private settings: AsciidocSettings;

  constructor(settings: AsciidocSettings) {
    this.settings = settings;
    this.sanitizer = new SanitizationLayer(settings);
    this.diagramProcessor = new DiagramProcessor(settings, this.sanitizer);
  }

  updateSettings(settings: AsciidocSettings): void {
    this.settings = settings;
    this.sanitizer.updateSettings(settings);
    this.diagramProcessor.updateSettings(settings);
  }

  /**
   * Lazy-load Asciidoctor.js (large library)
   */
  private getAsciidoctor(): ReturnType<typeof Asciidoctor> {
    if (!this.asciidoctor) {
      this.asciidoctor = Asciidoctor();
    }
    return this.asciidoctor;
  }

  /**
   * Render AsciiDoc source to safe HTML
   */
  async render(source: string, options?: RenderOptions): Promise<HTMLElement> {
    const container = document.createElement('div');
    container.className = 'asciidoc-content';

    try {
      // Layer 1 & 2: Convert with Asciidoctor.js in SECURE mode
      const asciidoctor = this.getAsciidoctor();
      const conversionOptions = getAsciidoctorOptions(this.settings);

      // Add base directory if provided (for relative links)
      if (options?.baseDir) {
        conversionOptions.attributes['imagesdir'] = options.baseDir;
      }

      const html = asciidoctor.convert(source, conversionOptions) as string;

      // Layer 3: Sanitize HTML output with DOMPurify
      const sanitizedFragment = this.sanitizer.sanitize(html);

      // Append sanitized content to container
      container.appendChild(sanitizedFragment);

      // Layer 4: Process diagrams with secure renderers
      await this.diagramProcessor.processDocument(container);

      // Add theme class
      container.classList.add(`theme-${this.settings.theme}`);

    } catch (error) {
      console.error('AsciiDoc render error:', error);
      container.innerHTML = this.renderError(error);
    }

    return container;
  }

  /**
   * Render error message
   */
  private renderError(error: unknown): string {
    const message = error instanceof Error ? error.message : 'Unknown rendering error';
    const escapedMessage = message
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    return `<div class="asciidoc-error">
      <div class="asciidoc-error-title">Rendering Error</div>
      <div class="asciidoc-error-message">${escapedMessage}</div>
    </div>`;
  }
}

/**
 * Render options for context
 */
export interface RenderOptions {
  baseDir?: string;
  fileName?: string;
}
