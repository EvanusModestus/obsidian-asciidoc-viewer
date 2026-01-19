import { App, PluginSettingTab, Setting } from 'obsidian';
import type AsciidocPlugin from '../AsciidocPlugin';
import { assessSecurityLevel, isAllowedKrokiServer } from '../security/SecurityConfig';

/**
 * Plugin settings tab with security status indicator
 */
export class AsciidocSettingTab extends PluginSettingTab {
  plugin: AsciidocPlugin;

  constructor(app: App, plugin: AsciidocPlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('h2', { text: 'AsciiDoc Viewer Settings' });

    // === Security Status Banner ===
    const securityBanner = containerEl.createDiv({ cls: 'asciidoc-security-banner' });
    this.updateSecurityBanner(securityBanner);

    // === Security Section ===
    containerEl.createEl('h3', { text: 'Security' });

    new Setting(containerEl)
      .setName('Safe Mode')
      .setDesc('SECURE: Maximum restrictions (recommended). SAFE: Allow includes from parent directories.')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('secure', 'SECURE (Recommended)')
          .addOption('safe', 'SAFE')
          .setValue(this.plugin.settings.safeMode)
          .onChange(async (value: 'secure' | 'safe') => {
            this.plugin.settings.safeMode = value;
            await this.plugin.saveSettings();
            this.updateSecurityBanner(securityBanner);
          })
      );

    // === Diagram Rendering ===
    containerEl.createEl('h3', { text: 'Diagram Rendering' });

    new Setting(containerEl)
      .setName('Diagram Strategy')
      .setDesc('Choose how diagrams are rendered. Mermaid is client-side and most secure.')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('disabled', 'Disabled')
          .addOption('mermaid-only', 'Mermaid Only (Secure)')
          .addOption('self-hosted-kroki', 'Self-Hosted Kroki (PlantUML)')
          .setValue(this.plugin.settings.diagramStrategy)
          .onChange(async (value: 'disabled' | 'mermaid-only' | 'self-hosted-kroki') => {
            this.plugin.settings.diagramStrategy = value;
            await this.plugin.saveSettings();
            this.updateSecurityBanner(securityBanner);
            this.display();  // Refresh to show/hide Kroki URL setting
          })
      );

    // Show Kroki server URL setting only when needed
    if (this.plugin.settings.diagramStrategy === 'self-hosted-kroki') {
      const krokiSetting = new Setting(containerEl)
        .setName('Kroki Server URL')
        .setDesc('URL of your self-hosted Kroki server (localhost or private network only)')
        .addText((text) =>
          text
            .setPlaceholder('http://localhost:8000')
            .setValue(this.plugin.settings.krokiServerUrl)
            .onChange(async (value) => {
              this.plugin.settings.krokiServerUrl = value;
              await this.plugin.saveSettings();
              this.updateKrokiValidation(krokiSetting, value);
            })
        );

      this.updateKrokiValidation(krokiSetting, this.plugin.settings.krokiServerUrl);
    }

    // === Features ===
    containerEl.createEl('h3', { text: 'Features' });

    new Setting(containerEl)
      .setName('Enable Math (LaTeX)')
      .setDesc('Render stem:latexmath blocks using KaTeX')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableMath)
          .onChange(async (value) => {
            this.plugin.settings.enableMath = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Enable Syntax Highlighting')
      .setDesc('Highlight code blocks')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableSyntaxHighlight)
          .onChange(async (value) => {
            this.plugin.settings.enableSyntaxHighlight = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Enable Table of Contents')
      .setDesc('Generate TOC for documents with :toc: attribute')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.enableTableOfContents)
          .onChange(async (value) => {
            this.plugin.settings.enableTableOfContents = value;
            await this.plugin.saveSettings();
          })
      );

    // === External Resources ===
    containerEl.createEl('h3', { text: 'External Resources' });

    const warningEl = containerEl.createDiv({ cls: 'setting-item-description' });
    warningEl.style.color = 'var(--text-warning)';
    warningEl.style.marginBottom = '1em';
    warningEl.setText('Allowing external resources may expose your IP address and browsing activity.');

    new Setting(containerEl)
      .setName('Allow External Images')
      .setDesc('Load images from external URLs (potential privacy risk)')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.allowExternalImages)
          .onChange(async (value) => {
            this.plugin.settings.allowExternalImages = value;
            await this.plugin.saveSettings();
            this.updateSecurityBanner(securityBanner);
          })
      );

    new Setting(containerEl)
      .setName('Allow External Links')
      .setDesc('Allow clickable external URLs in documents')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.allowExternalLinks)
          .onChange(async (value) => {
            this.plugin.settings.allowExternalLinks = value;
            await this.plugin.saveSettings();
          })
      );

    // === Appearance ===
    containerEl.createEl('h3', { text: 'Appearance' });

    new Setting(containerEl)
      .setName('Theme')
      .setDesc('Visual theme for rendered AsciiDoc')
      .addDropdown((dropdown) =>
        dropdown
          .addOption('obsidian-native', 'Obsidian Native')
          .addOption('asciidoctor', 'Classic Asciidoctor')
          .addOption('default', 'Minimal')
          .setValue(this.plugin.settings.theme)
          .onChange(async (value: 'obsidian-native' | 'asciidoctor' | 'default') => {
            this.plugin.settings.theme = value;
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName('Font Size')
      .setDesc('Base font size for rendered content (px)')
      .addSlider((slider) =>
        slider
          .setLimits(12, 24, 1)
          .setValue(this.plugin.settings.fontSize)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.fontSize = value;
            await this.plugin.saveSettings();
          })
      );
  }

  /**
   * Update security status banner based on current settings
   */
  private updateSecurityBanner(el: HTMLElement): void {
    el.empty();
    el.style.padding = '12px 16px';
    el.style.borderRadius = '6px';
    el.style.marginBottom = '1.5em';

    const level = assessSecurityLevel(this.plugin.settings);

    switch (level) {
      case 'maximum':
        el.style.background = 'var(--background-modifier-success, rgba(0,180,0,0.15))';
        el.style.border = '1px solid var(--text-success, #00aa00)';
        el.createEl('strong', { text: 'MAXIMUM SECURITY' });
        el.createEl('p', {
          text: 'All restrictions active. No external network calls. Safe for untrusted documents.',
        }).style.marginBottom = '0';
        break;

      case 'secure':
        el.style.background = 'var(--background-secondary)';
        el.style.border = '1px solid var(--background-modifier-border)';
        el.createEl('strong', { text: 'SECURE' });
        el.createEl('p', {
          text: 'Core protections active. Some features may require network access.',
        }).style.marginBottom = '0';
        break;

      case 'reduced':
        el.style.background = 'var(--background-modifier-error-hover, rgba(255,180,0,0.15))';
        el.style.border = '1px solid var(--text-warning, #dd9900)';
        el.createEl('strong', { text: 'REDUCED SECURITY' });
        el.createEl('p', {
          text: 'Some protections disabled. Only use with trusted documents.',
        }).style.marginBottom = '0';
        break;
    }
  }

  /**
   * Update Kroki URL validation indicator
   */
  private updateKrokiValidation(setting: Setting, url: string): void {
    const descEl = setting.descEl;
    if (!descEl) return;

    // Remove existing validation message
    const existingValidation = descEl.querySelector('.kroki-validation');
    if (existingValidation) existingValidation.remove();

    if (!url) return;

    const validationEl = descEl.createSpan({ cls: 'kroki-validation' });
    validationEl.style.display = 'block';
    validationEl.style.marginTop = '4px';

    if (isAllowedKrokiServer(url)) {
      validationEl.style.color = 'var(--text-success)';
      validationEl.setText('Valid: localhost/private network');
    } else {
      validationEl.style.color = 'var(--text-error)';
      validationEl.setText('Blocked: Only localhost or private IPs allowed');
    }
  }
}
