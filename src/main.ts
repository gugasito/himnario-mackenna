import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideIonicAngular } from '@ionic/angular';
import { provideRouter, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

bootstrapApplication(AppComponent, {
  providers: [
    provideHttpClient(),
    provideIonicAngular(),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' }), withViewTransitions({
      skipInitialTransition: true,
      onViewTransitionCreated: ({ transition, to }) => {
        // The dock applies a live backdrop blur. A captured route snapshot is
        // painted outside that backdrop until the transition finishes, making
        // catalog rows pop in sharply at the end on Android WebView.
        if (to.routeConfig?.path === 'himnos') transition.skipTransition();
      }
    }))
  ]
}).catch((error: unknown) => console.error(error));
