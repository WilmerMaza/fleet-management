/**
 * Pruebas del store del detalle: publicar es explícito y continúa la
 * sincronización mientras el API reporte pendientes (con tope).
 */
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import {
  LoyaltyProgram,
  LoyaltyProgramPublication,
  LoyaltyWalletSyncRun,
} from '../../../data-access/models';
import { LOYALTY_REPOSITORY } from '../../../data-access/tokens/repositories.tokens';
import { LoyaltyProgramDetailStore } from './loyalty-program-detail.store';

const PUBLICATION: LoyaltyProgramPublication = {
  revision: 3,
  publishedRevision: 3,
  publishedAt: '2026-12-19T10:00:00.000Z',
  hasUnpublishedChanges: false,
  activeEnrollments: 4,
  activeCards: 4,
  providers: [
    { provider: 'GOOGLE', total: 3, synced: 3, pending: 0, failed: 0, lastSyncedAt: null },
    { provider: 'APPLE', total: 1, synced: 1, pending: 0, failed: 0, lastSyncedAt: null },
  ],
  recentErrors: [],
};

const PROGRAM = {
  id: 'p1',
  name: 'Cambio de aceite',
  visitsRequired: 5,
  status: 'ACTIVE',
  passDesign: { revision: 3, hasUnpublishedChanges: true },
} as unknown as LoyaltyProgram;

function run(remaining: number, synced = 1): LoyaltyWalletSyncRun {
  return { processed: synced, synced, failed: 0, remaining };
}

describe('LoyaltyProgramDetailStore', () => {
  const repo = {
    getProgram: vi.fn(() => of(PROGRAM)),
    getPublication: vi.fn(() => of(PUBLICATION)),
    publishPassDesign: vi.fn(),
    syncPublication: vi.fn(),
  };

  function setup(): LoyaltyProgramDetailStore {
    TestBed.configureTestingModule({
      providers: [
        LoyaltyProgramDetailStore,
        { provide: LOYALTY_REPOSITORY, useValue: repo },
        { provide: AuthService, useValue: { businessId: () => 'b1' } },
      ],
    });
    return TestBed.inject(LoyaltyProgramDetailStore);
  }

  beforeEach(() => vi.clearAllMocks());

  it('publica la revisión pedida y repite la sync hasta vaciar pendientes', async () => {
    const store = setup();
    await firstValueFrom(store.load('p1'));
    repo.publishPassDesign.mockReturnValue(
      of({ affectedPasses: 4, sync: run(2, 2), publication: PUBLICATION }),
    );
    repo.syncPublication
      .mockReturnValueOnce(of({ sync: run(1), publication: PUBLICATION }))
      .mockReturnValueOnce(of({ sync: run(0), publication: PUBLICATION }));

    const outcome = await firstValueFrom(store.publish(3));

    expect(repo.publishPassDesign).toHaveBeenCalledWith('b1', 'p1', 3);
    expect(repo.syncPublication).toHaveBeenCalledTimes(2);
    expect(repo.syncPublication).toHaveBeenCalledWith('b1', 'p1', false);
    expect(outcome).toEqual({ affectedPasses: 4, synced: 4, failed: 0, remaining: 0 });
    expect(store.publishing()).toBe(false);
    expect(store.design()?.hasUnpublishedChanges).toBe(false);
  });

  it('no sincroniza de más si la publicación ya dejó todo al día', async () => {
    const store = setup();
    await firstValueFrom(store.load('p1'));
    repo.publishPassDesign.mockReturnValue(
      of({ affectedPasses: 0, sync: run(0, 0), publication: PUBLICATION }),
    );

    await firstValueFrom(store.publish(3));

    expect(repo.syncPublication).not.toHaveBeenCalled();
  });
});
