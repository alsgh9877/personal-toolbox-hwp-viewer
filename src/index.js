export { HwpViewerEngine, HwpEngineError } from './hwp-viewer-engine.js';
export { PersonalHwpViewer, mountHwpViewer } from './hwp-viewer-module.js';
import { mountHwpViewer } from './hwp-viewer-module.js';

/**
 * Optional Custom Element (<personal-hwp-viewer>) for declarative embedding
 * inside Personal Toolbox without coupling to any host framework.
 */
export class PersonalHwpViewerElement extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  connectedCallback() {
    if (this._viewer) return;
    this.style.display = 'block';
    this.style.width = this.style.width || '100%';
    this.style.height = this.style.height || '100%';
    this._viewer = mountHwpViewer(this, {
      wasmUrl: this.getAttribute('wasm-url') || undefined,
      moduleUrl: this.getAttribute('module-url') || undefined,
      onDocumentLoaded: (summary) => {
        this.dispatchEvent(new CustomEvent('hwp-loaded', { detail: summary }));
      },
      onError: (err) => {
        this.dispatchEvent(new CustomEvent('hwp-error', { detail: err }));
      },
    });
  }

  disconnectedCallback() {
    this._viewer?.destroy();
    this._viewer = null;
  }

  get viewer() {
    return this._viewer;
  }
}

export function registerHwpViewerElement(tagName = 'personal-hwp-viewer') {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, PersonalHwpViewerElement);
  }
}
