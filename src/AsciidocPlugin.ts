import { Plugin, WorkspaceLeaf } from 'obsidian';
import {
  AsciidocSettings,
  DEFAULT_SETTINGS,
  ASCIIDOC_VIEW_TYPE,
  ASCIIDOC_EXTENSIONS,
} from './settings/SettingsInterface';
import { AsciidocView } from './views/AsciidocView';
import { AsciidocSettingTab } from './settings/SettingsTab';

/**
 * Main plugin class - handles lifecycle and file type registration
 */
export default class AsciidocPlugin extends Plugin {
  settings: AsciidocSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    console.log('Loading AsciiDoc Viewer plugin');

    // Load settings
    await this.loadSettings();

    // Register file extensions for .adoc, .asciidoc, .asc files
    this.registerExtensions(ASCIIDOC_EXTENSIONS, ASCIIDOC_VIEW_TYPE);

    // Register the AsciiDoc view
    this.registerView(
      ASCIIDOC_VIEW_TYPE,
      (leaf: WorkspaceLeaf) => new AsciidocView(leaf, this)
    );

    // Add settings tab
    this.addSettingTab(new AsciidocSettingTab(this.app, this));

    // Add command to manually open current file as AsciiDoc
    this.addCommand({
      id: 'open-as-asciidoc',
      name: 'Open current file as AsciiDoc',
      checkCallback: (checking: boolean) => {
        const file = this.app.workspace.getActiveFile();
        if (file && ASCIIDOC_EXTENSIONS.includes(file.extension)) {
          if (!checking) {
            this.openFileAsAsciidoc(file.path);
          }
          return true;
        }
        return false;
      },
    });

    // Add command to reload current AsciiDoc view
    this.addCommand({
      id: 'reload-asciidoc-view',
      name: 'Reload AsciiDoc view',
      checkCallback: (checking: boolean) => {
        const view = this.app.workspace.getActiveViewOfType(AsciidocView);
        if (view) {
          if (!checking) {
            view.onSettingsChange();
          }
          return true;
        }
        return false;
      },
    });

    // Add command to toggle edit/read mode (Ctrl+E equivalent)
    this.addCommand({
      id: 'toggle-asciidoc-mode',
      name: 'Toggle edit/read mode',
      hotkeys: [{ modifiers: ['Mod'], key: 'e' }],
      checkCallback: (checking: boolean) => {
        const view = this.app.workspace.getActiveViewOfType(AsciidocView);
        if (view) {
          if (!checking) {
            view.toggleMode();
          }
          return true;
        }
        return false;
      },
    });
  }

  onunload(): void {
    console.log('Unloading AsciiDoc Viewer plugin');
  }

  /**
   * Load settings from disk
   */
  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  /**
   * Save settings to disk and notify views
   */
  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);

    // Notify all open AsciiDoc views of settings change
    this.app.workspace.getLeavesOfType(ASCIIDOC_VIEW_TYPE).forEach((leaf) => {
      const view = leaf.view;
      if (view instanceof AsciidocView) {
        view.onSettingsChange();
      }
    });
  }

  /**
   * Open a file in AsciiDoc view
   */
  private async openFileAsAsciidoc(path: string): Promise<void> {
    const leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(
      this.app.vault.getAbstractFileByPath(path) as any,
      { state: { mode: 'preview' } }
    );
  }
}
