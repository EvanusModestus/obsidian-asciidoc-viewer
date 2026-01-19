import { TextFileView, WorkspaceLeaf, setIcon } from 'obsidian';
import type AsciidocPlugin from '../AsciidocPlugin';
import { ASCIIDOC_VIEW_TYPE } from '../settings/SettingsInterface';
import { AsciidocRenderer } from '../renderer/AsciidocRenderer';

type ViewMode = 'source' | 'preview';

/**
 * TextFileView extension for editing and rendering .adoc files
 * Supports source mode (editing) and preview mode (rendered view)
 */
export class AsciidocView extends TextFileView {
  private plugin: AsciidocPlugin;
  private renderer: AsciidocRenderer;

  // View elements
  private toolbar: HTMLElement;
  private editorContainer: HTMLElement;
  private previewContainer: HTMLElement;
  private editorEl: HTMLTextAreaElement;

  // State
  private currentMode: ViewMode = 'preview';
  private isEditing = false;

  constructor(leaf: WorkspaceLeaf, plugin: AsciidocPlugin) {
    super(leaf);
    this.plugin = plugin;
    this.renderer = new AsciidocRenderer(plugin.settings);

    this.createUI();
  }

  /**
   * Create the view UI with toolbar and containers
   */
  private createUI(): void {
    // Clear any existing content
    this.contentEl.empty();
    this.contentEl.addClass('asciidoc-view-container');

    // Create toolbar
    this.toolbar = this.contentEl.createDiv({ cls: 'asciidoc-toolbar' });
    this.createToolbar();

    // Create editor container (hidden by default)
    this.editorContainer = this.contentEl.createDiv({ cls: 'asciidoc-editor-container' });
    this.editorContainer.style.display = 'none';

    // Create text editor
    this.editorEl = this.editorContainer.createEl('textarea', {
      cls: 'asciidoc-editor',
      attr: {
        spellcheck: 'false',
        placeholder: 'Write your AsciiDoc here...',
      },
    });

    // Handle editor changes
    this.editorEl.addEventListener('input', () => {
      this.data = this.editorEl.value;
      this.requestSave();
    });

    // Handle keyboard shortcuts in editor
    this.editorEl.addEventListener('keydown', (e) => {
      // Ctrl/Cmd + S to save and preview
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        this.switchMode('preview');
      }
      // Tab for indentation
      if (e.key === 'Tab') {
        e.preventDefault();
        const start = this.editorEl.selectionStart;
        const end = this.editorEl.selectionEnd;
        const value = this.editorEl.value;
        this.editorEl.value = value.substring(0, start) + '  ' + value.substring(end);
        this.editorEl.selectionStart = this.editorEl.selectionEnd = start + 2;
        this.data = this.editorEl.value;
        this.requestSave();
      }
    });

    // Create preview container
    this.previewContainer = this.contentEl.createDiv({ cls: 'asciidoc-preview-container asciidoc-view' });

    // Set initial mode
    this.updateModeUI();
  }

  /**
   * Create toolbar with mode toggle buttons
   */
  private createToolbar(): void {
    // Mode toggle group
    const modeGroup = this.toolbar.createDiv({ cls: 'asciidoc-toolbar-group' });

    // Source/Edit button
    const sourceBtn = modeGroup.createEl('button', {
      cls: 'asciidoc-toolbar-btn',
      attr: { 'aria-label': 'Edit source', 'data-mode': 'source' },
    });
    setIcon(sourceBtn, 'code');
    sourceBtn.createSpan({ text: 'Edit' });
    sourceBtn.addEventListener('click', () => this.switchMode('source'));

    // Preview/Read button
    const previewBtn = modeGroup.createEl('button', {
      cls: 'asciidoc-toolbar-btn',
      attr: { 'aria-label': 'Preview', 'data-mode': 'preview' },
    });
    setIcon(previewBtn, 'eye');
    previewBtn.createSpan({ text: 'Read' });
    previewBtn.addEventListener('click', () => this.switchMode('preview'));

    // File info
    const fileInfo = this.toolbar.createDiv({ cls: 'asciidoc-toolbar-info' });
    fileInfo.createSpan({ cls: 'asciidoc-file-type', text: 'AsciiDoc' });
  }

  /**
   * Switch between source and preview modes
   */
  private async switchMode(mode: ViewMode): Promise<void> {
    if (mode === this.currentMode) return;

    this.currentMode = mode;
    this.updateModeUI();

    if (mode === 'preview') {
      // Switching to preview - render the content
      await this.renderPreview();
    } else {
      // Switching to source - sync editor content
      this.editorEl.value = this.data;
      // Focus editor
      setTimeout(() => this.editorEl.focus(), 0);
    }
  }

  /**
   * Update UI to reflect current mode
   */
  private updateModeUI(): void {
    // Update button states
    const buttons = this.toolbar.querySelectorAll('.asciidoc-toolbar-btn');
    buttons.forEach((btn) => {
      const btnMode = btn.getAttribute('data-mode');
      btn.classList.toggle('is-active', btnMode === this.currentMode);
    });

    // Show/hide containers
    if (this.currentMode === 'source') {
      this.editorContainer.style.display = 'flex';
      this.previewContainer.style.display = 'none';
    } else {
      this.editorContainer.style.display = 'none';
      this.previewContainer.style.display = 'block';
    }
  }

  /**
   * Render AsciiDoc content to preview
   */
  private async renderPreview(): Promise<void> {
    // Update renderer settings
    this.renderer.updateSettings(this.plugin.settings);

    // Render AsciiDoc to HTML
    const renderedContent = await this.renderer.render(this.data, {
      baseDir: this.file?.parent?.path,
      fileName: this.file?.name,
    });

    // Clear and append new content
    this.previewContainer.empty();
    this.previewContainer.appendChild(renderedContent);

    // Apply font size setting
    this.previewContainer.style.fontSize = `${this.plugin.settings.fontSize}px`;
  }

  /**
   * Return view type identifier
   */
  getViewType(): string {
    return ASCIIDOC_VIEW_TYPE;
  }

  /**
   * Return display text (file name)
   */
  getDisplayText(): string {
    return this.file?.basename ?? 'AsciiDoc';
  }

  /**
   * Return icon for the view tab
   */
  getIcon(): string {
    return 'file-text';
  }

  /**
   * Called when file content is loaded
   */
  async setViewData(data: string, clear: boolean): Promise<void> {
    if (clear) {
      this.clear();
    }

    // Store the data
    this.data = data;

    // Update editor content
    this.editorEl.value = data;

    // Render preview if in preview mode
    if (this.currentMode === 'preview') {
      await this.renderPreview();
    }
  }

  /**
   * Return current editor content for saving
   */
  getViewData(): string {
    return this.data;
  }

  /**
   * Clear the view content
   */
  clear(): void {
    this.previewContainer.empty();
    this.editorEl.value = '';
  }

  /**
   * Called when view settings might have changed
   */
  async onSettingsChange(): Promise<void> {
    this.renderer.updateSettings(this.plugin.settings);
    if (this.data && this.currentMode === 'preview') {
      await this.renderPreview();
    }
  }

  /**
   * Check if view can accept specific file extension
   */
  canAcceptExtension(extension: string): boolean {
    return ['adoc', 'asciidoc', 'asc'].includes(extension.toLowerCase());
  }

  /**
   * Toggle between source and preview modes
   * Used by the plugin command for Ctrl+E hotkey
   */
  toggleMode(): void {
    const newMode = this.currentMode === 'source' ? 'preview' : 'source';
    this.switchMode(newMode);
  }
}
