import type { AsciidocSettings } from '../settings/SettingsInterface';
import { MermaidConverter } from '../converters/MermaidConverter';
import { PlantUMLConverter } from '../converters/PlantUMLConverter';
import { SanitizationLayer } from './SanitizationLayer';

/**
 * Unified diagram processor - coordinates Mermaid and PlantUML rendering
 * All SVG output is sanitized before DOM insertion for defense-in-depth
 */
export class DiagramProcessor {
  private mermaid: MermaidConverter;
  private plantuml: PlantUMLConverter;
  private sanitizer: SanitizationLayer;
  private settings: AsciidocSettings;

  constructor(settings: AsciidocSettings, sanitizer: SanitizationLayer) {
    this.settings = settings;
    this.sanitizer = sanitizer;
    this.mermaid = new MermaidConverter();
    this.plantuml = new PlantUMLConverter(settings);
  }

  updateSettings(settings: AsciidocSettings): void {
    this.settings = settings;
    this.plantuml.updateSettings(settings);
  }

  /**
   * Process all diagram blocks in the document
   */
  async processDocument(container: HTMLElement): Promise<void> {
    if (this.settings.diagramStrategy === 'disabled') {
      return;
    }

    // Process Mermaid blocks
    await this.processMermaidBlocks(container);

    // Process PlantUML blocks (if enabled)
    if (this.settings.diagramStrategy === 'self-hosted-kroki') {
      await this.processPlantUMLBlocks(container);
    }
  }

  /**
   * Find and render Mermaid diagram blocks
   * AsciiDoc patterns: [source,mermaid] or [mermaid]
   */
  private async processMermaidBlocks(container: HTMLElement): Promise<void> {
    // Find blocks with mermaid language class
    const mermaidBlocks = container.querySelectorAll(
      'pre.highlight code.language-mermaid, ' +
      'div.listingblock.mermaid pre code, ' +
      'div.mermaid, ' +
      'pre[data-lang="mermaid"] code'
    );

    for (let i = 0; i < mermaidBlocks.length; i++) {
      const block = mermaidBlocks[i] as HTMLElement;
      const code = block.textContent || '';

      if (!code.trim()) continue;

      try {
        const svg = await this.mermaid.render(code);
        const wrapper = document.createElement('div');
        wrapper.className = 'diagram diagram-mermaid';
        // Sanitize SVG output for defense-in-depth (even Mermaid strict mode)
        wrapper.appendChild(this.sanitizer.sanitize(svg));

        // Replace the original block
        const parent = block.closest('pre') || block.closest('div.listingblock') || block;
        parent.replaceWith(wrapper);
      } catch (error) {
        console.error('Failed to render Mermaid diagram:', error);
      }
    }
  }

  /**
   * Find and render PlantUML diagram blocks
   * AsciiDoc patterns: [plantuml] or [source,plantuml]
   */
  private async processPlantUMLBlocks(container: HTMLElement): Promise<void> {
    // Find blocks with plantuml language class
    const plantumlBlocks = container.querySelectorAll(
      'pre.highlight code.language-plantuml, ' +
      'div.listingblock.plantuml pre code, ' +
      'div.plantuml, ' +
      'pre[data-lang="plantuml"] code'
    );

    // Convert NodeList to array for iteration
    const blocksArray = Array.from(plantumlBlocks);

    for (const block of blocksArray) {
      const code = (block as HTMLElement).textContent || '';

      if (!code.trim()) continue;

      try {
        const svg = await this.plantuml.render(code);
        const wrapper = document.createElement('div');
        wrapper.className = 'diagram diagram-plantuml';
        // Sanitize SVG from Kroki server for defense-in-depth
        wrapper.appendChild(this.sanitizer.sanitize(svg));

        // Replace the original block
        const parent = block.closest('pre') || block.closest('div.listingblock') || block;
        if (parent) parent.replaceWith(wrapper);
      } catch (error) {
        console.error('Failed to render PlantUML diagram:', error);
      }
    }
  }
}
