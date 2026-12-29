import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import localeEs from '@angular/common/locales/es';
import {
  ApplicationConfig,
  DEFAULT_CURRENCY_CODE,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { routes } from './app.routes';
import { isDemoMode } from './core/api.config';
import { DemoWorkshopService } from './core/demo-workshop.service';
import { WorkshopService } from './core/workshop.service';

registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // GitHub Pages no conoce las rutas de Angular: con # el enlace a un taller no da 404.
    provideRouter(routes, withComponentInputBinding(), ...(isDemoMode() ? [withHashLocation()] : [])),
    provideHttpClient(withFetch()),
    { provide: LOCALE_ID, useValue: 'es' },
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'EUR' },
    // En GitHub Pages los componentes reciben el servicio de demo sin saberlo.
    ...(isDemoMode() ? [{ provide: WorkshopService, useClass: DemoWorkshopService }] : []),
  ],
};
