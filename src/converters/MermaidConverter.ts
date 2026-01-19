import mermaid from 'mermaid';

/**
 * Mermaid.js converter with strict security settings
 * Client-side rendering - no external network calls
 */
export class MermaidConverter {
  private initialized = false;
  private renderCounter = 0;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize Mermaid with secure configuration
   */
  private initialize(): void {
    if (this.initialized) return;

    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',  // Maximum security - disables click handlers, HTML labels
      theme: 'default',
      flowchart: {
        htmlLabels: false,  // Disable HTML in labels to prevent XSS
        useMaxWidth: true,
      },
      sequence: {
        useMaxWidth: true,
      },
      gantt: {
        useMaxWidth: true,
      },
      // Performance and DoS protection
      maxTextSize: 50000,  // Prevent large diagram DoS
      deterministicIds: true,
    });

    this.initialized = true;
  }

  /**
   * Render Mermaid diagram code to SVG
   */
  async render(code: string): Promise<string> {
    try {
      // Validate code length
      if (code.length > 50000) {
        return this.renderError('Diagram code exceeds maximum allowed length');
      }

      // Generate unique ID for this render
      const id = `mermaid-diagram-${this.renderCounter++}`;

      // Render the diagram
      const { svg } = await mermaid.render(id, code);

      return svg;
    } catch (error) {
      console.error('Mermaid render error:', error);
      return this.renderError(error instanceof Error ? error.message : 'Unknown error');
    }
  }

  /**
   * Check if code looks like valid Mermaid syntax
   */
  isValidMermaidCode(code: string): boolean {
    const trimmed = code.trim().toLowerCase();
    const validStarts = [
      'graph', 'flowchart', 'sequencediagram', 'sequence',
      'classDiagram', 'class', 'statediagram', 'state',
      'erdiagram', 'er', 'journey', 'gantt', 'pie',
      'requirementdiagram', 'gitgraph', 'mindmap', 'timeline',
      'zenuml', 'sankey', 'xy', 'block',
    ];

    return validStarts.some(start =>
      trimmed.startsWith(start.toLowerCase()) ||
      trimmed.startsWith(start.toLowerCase() + ' ') ||
      trimmed.startsWith(start.toLowerCase() + '\n')
    );
  }

  /**
   * Render error message as styled HTML
   */
  private renderError(message: string): string {
    const escapedMessage = this.escapeHtml(message);
    return `<div class="mermaid-error">
      <div class="mermaid-error-title">Diagram Error</div>
      <div class="mermaid-error-message">${escapedMessage}</div>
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
