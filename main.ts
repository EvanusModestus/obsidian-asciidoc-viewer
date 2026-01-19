/**
 * Obsidian AsciiDoc Viewer Plugin
 *
 * Secure AsciiDoc rendering with defense-in-depth security model:
 * 1. Asciidoctor.js SECURE mode (input processing)
 * 2. Attribute filtering (pre-conversion)
 * 3. DOMPurify sanitization (post-conversion)
 * 4. Secure diagram renderers (Mermaid/Kroki)
 */

export { default } from './src/AsciidocPlugin';
