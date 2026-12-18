import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { GfxSettingsService } from './core/gfx/gfx-settings.service';
import { ThemeService } from './core/theme/theme.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {
  protected readonly gfx = inject(GfxSettingsService);
  protected readonly theme = inject(ThemeService);
}
