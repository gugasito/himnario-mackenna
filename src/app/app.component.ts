import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IonIcon } from '@ionic/angular/ion-icon';
import { addIcons } from 'ionicons';
import { arrowBack, searchOutline, closeCircle, sunnyOutline, moonOutline, phonePortraitOutline, alertCircleOutline, refreshOutline, textOutline, removeOutline, addOutline, checkmarkCircleOutline, settingsOutline } from 'ionicons/icons';
import { HymnalService } from './core/hymnal.service';
import { PreferencesService } from './core/preferences.service';

@Component({
  selector: 'app-root', standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IonIcon],
  template: `
    <div class="app-frame">
      @if (isHome()) {
        <header class="topbar">
          <a class="brand-lockup" routerLink="/" aria-label="Himnario Mackenna, inicio">
            <img src="/brand/logo_mackenna_blanco.svg" alt="Iglesia IEUCB Mackenna" />
          </a>
          <a class="settings-link" routerLink="/ajustes" routerLinkActive="active" ariaCurrentWhenActive="page" aria-label="Ajustes"><ion-icon name="settings-outline" aria-hidden="true"></ion-icon></a>
        </header>
      } @else if (!isReader()) {
        <header class="topbar inner-topbar">
          <a class="back-home" routerLink="/" aria-label="Volver a Inicio"><ion-icon name="arrow-back" aria-hidden="true"></ion-icon><img src="/brand/logo_mackenna_blanco.svg" alt="" /><span>Inicio</span></a>
        </header>
      }
      <main id="main-content" class="main-content" [class.home-layout]="isHome()" [class.inner-layout]="!isHome() && !isReader()" [class.reader-layout]="isReader()">
        @if (hymnal.status() === 'loading') {
          <section class="state-panel loading-panel" role="status" aria-live="polite"><span class="loader" aria-hidden="true"></span><p>Preparando el himnario…</p></section>
        } @else if (hymnal.status() === 'error') {
          <section class="state-panel error-panel" role="alert"><div class="state-icon"><ion-icon name="alert-circle-outline"></ion-icon></div><h1>No pudimos abrir el himnario</h1><p>{{ hymnal.error() }}</p><button class="button button-primary" (click)="retry()"><ion-icon name="refresh-outline"></ion-icon> Intentar de nuevo</button></section>
        } @else {
          <router-outlet />
        }
      </main>
      @if (hymnal.status() === 'ready') {
        <nav class="tabbar" aria-label="Navegación principal">
          <button type="button" class="nav-featured" aria-label="Buscar himnos" (click)="openCatalogSearch($event)"><span class="nav-featured-disc"><ion-icon name="search-outline" aria-hidden="true"></ion-icon></span></button>
        </nav>
      }
    </div>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  readonly hymnal = inject(HymnalService);
  readonly preferences = inject(PreferencesService);
  private readonly router = inject(Router);
  private focusSearchOnNavigation = false;
  private readonly androidBack = (): void => {
    if (this.isReader()) void this.router.navigate(['/himnos'], { replaceUrl: true });
    else if (this.router.url.startsWith('/himnos')) void this.router.navigate(['/'], { replaceUrl: true });
  };

  constructor() {
    window.addEventListener('himnario:android-back', this.androidBack);
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.focusPageHeading();
      }
    });
    addIcons({ settingsOutline, searchOutline, arrowBack, closeCircle, sunnyOutline, moonOutline, phonePortraitOutline, alertCircleOutline, refreshOutline, textOutline, removeOutline, addOutline, checkmarkCircleOutline });
  }

  ngOnInit(): void { void this.initialize(); }
  ngOnDestroy(): void { window.removeEventListener('himnario:android-back', this.androidBack); }
  isHome(): boolean { return this.router.url === '/' || this.router.url === ''; }
  isReader(): boolean { return this.router.url.startsWith('/himno/'); }
  openCatalogSearch(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (this.router.url.startsWith('/himnos')) {
      this.focusCatalogSearchInput();
      return;
    }
    this.focusSearchOnNavigation = true;
    void this.router.navigate(['/himnos'], { replaceUrl: this.isReader() });
  }
  focusPageHeading(): void {
    const focusSearch = this.router.url.startsWith('/himnos') && this.focusSearchOnNavigation;
    this.focusSearchOnNavigation = false;
    requestAnimationFrame(() => {
      if (focusSearch) {
        this.focusCatalogSearchInput();
        return;
      }
      const heading = document.querySelector<HTMLElement>('#main-content h1');
      if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
    });
  }
  private focusCatalogSearchInput(): void {
    document.querySelector<HTMLInputElement>('.catalog-page input[type="search"]')?.focus({ preventScroll: true });
  }
  async retry(): Promise<void> { await this.hymnal.load(); }
  private async initialize(): Promise<void> { await this.preferences.load(); await this.hymnal.load(); }
}
