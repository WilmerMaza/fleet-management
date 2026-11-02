import { Component, inject } from '@angular/core';
import { DemoService } from './demo.service';

@Component({
  selector: 'app-demo',
  templateUrl: './demo.page.html',
  styleUrl: './demo.page.scss',
})
export class DemoPage {
  private readonly demo = inject(DemoService);
}
