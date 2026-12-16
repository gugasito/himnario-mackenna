import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular/ion-icon';
import { addIcons } from 'ionicons';
import { bookOutline, heartOutline } from 'ionicons/icons';
import { HymnalService } from '../core/hymnal.service';
import { PreferencesService } from '../core/preferences.service';

@Component({ selector: 'app-home-page', standalone: true, imports: [RouterLink, IonIcon], template: `
  <section class="home-page page-wrap">
    <div class="home-welcome"><span class="eyebrow">IEUCB MACKENNA</span><h1>Himnario</h1></div>
    <div class="quick-links">
      <a routerLink="/himnos" [attr.aria-label]="'Todos los himnos, ' + hymnal.hymns().length + ' en el catálogo'"><span class="quick-icon"><ion-icon name="book-outline" aria-hidden="true"></ion-icon></span><strong>Todos los himnos</strong></a>
      <a routerLink="/favoritos" [attr.aria-label]="'Favoritos, ' + preferences.value().favorites.length + ' guardados'"><span class="quick-icon"><ion-icon name="heart-outline" aria-hidden="true"></ion-icon></span><strong>Favoritos</strong></a>
    </div>
  </section>
` })
export class HomePageComponent {
  readonly hymnal = inject(HymnalService);
  readonly preferences = inject(PreferencesService);
  constructor() { addIcons({ bookOutline, heartOutline }); }
}
