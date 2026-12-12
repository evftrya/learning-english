import { getProfile, getLatestAssessment } from '../storage/repository.js';
import { $, clear } from '../utils/dom.js';

export class Router {
  constructor(shell, routes) {
    this.shell = shell;
    this.routes = routes;
    this.currentCleanup = null;
  }

  async start() {
    window.addEventListener('hashchange', () => this.render());
    if (!window.location.hash) window.location.hash = '#/';
    await this.render();
  }

  match(hash) {
    const path = hash.replace(/^#/, '') || '/';
    for (const r of this.routes) {
      const params = this.matchPath(r.path, path);
      if (params !== null) return { route: r, params };
    }
    return null;
  }

  matchPath(pattern, path) {
    const pParts = path.split('/').filter(Boolean);
    const rParts = pattern.split('/').filter(Boolean);
    if (pParts.length !== rParts.length) return null;
    const params = {};
    for (let i = 0; i < rParts.length; i++) {
      if (rParts[i].startsWith(':')) params[rParts[i].slice(1)] = pParts[i];
      else if (rParts[i] !== pParts[i]) return null;
    }
    return params;
  }

  async render() {
    const match = this.match(window.location.hash);
    if (!match) { window.location.hash = '#/'; return; }
    const { route, params } = match;

    // Guards
    const profile = await getProfile();
    const assessment = await getLatestAssessment();
    const needsProfile = !route.skipProfileGuard && !profile;
    const needsAssessment = route.requiresAssessment && !assessment;

    if (needsProfile && route.path !== '/onboarding') {
      window.location.hash = '#/onboarding';
      return;
    }
    if (needsAssessment) {
      window.location.hash = '#/assessment';
      return;
    }

    if (this.currentCleanup) this.currentCleanup();
    this.shell.updateNav(route.path, assessment, profile);

    const main = $('#app-main');
    clear(main);
    const container = document.createElement('div');
    container.className = 'container';
    main.appendChild(container);
    try {
      const cleanup = await route.render(container, params);
      this.currentCleanup = typeof cleanup === 'function' ? cleanup : null;
    } catch (e) {
      console.error(e);
      container.innerHTML = `<div class="card"><p class="muted">Terjadi error: ${e.message}</p></div>`;
    }
  }
}