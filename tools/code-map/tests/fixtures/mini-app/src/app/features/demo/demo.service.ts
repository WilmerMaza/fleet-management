import { Injectable } from '@angular/core';
import { SharedUtil } from '../../data-access/shared.util';

@Injectable({ providedIn: 'root' })
export class DemoService {
  label() {
    return SharedUtil.nameOf('demo');
  }
}
