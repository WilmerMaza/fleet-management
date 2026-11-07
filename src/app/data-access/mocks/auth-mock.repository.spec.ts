/**
 * Login y directorio respetan el tenant: un negocio, dos negocios, sin cruce.
 */
import { firstValueFrom } from 'rxjs';
import { BusinessSelectionRequiredError } from '../models';
import { AuthMockRepository } from './auth-mock.repository';
import { mockDb } from './mock-db';
import { NORTE_BUSINESS_ID } from './tenant-seed';

describe('AuthMockRepository tenancy', () => {
  const repo = new AuthMockRepository();

  it('entra al taller demo sin pedir negocio', async () => {
    const session = await firstValueFrom(
      repo.login({ email: 'admin@fleet.local', password: 'demo123' }),
    );
    expect(session.business.id).toBe(mockDb.business.id);
    expect(session.user.roleCodes).toEqual(['ADMIN']);
  });

  it('pide elegir negocio cuando la identidad está en dos tenants', async () => {
    await expect(
      firstValueFrom(repo.login({ email: 'operador@fleet.local', password: 'demo123' })),
    ).rejects.toBeInstanceOf(BusinessSelectionRequiredError);
  });

  it('aísla el directorio de Lubricantes del Norte', async () => {
    const norte = await firstValueFrom(repo.listUsers(NORTE_BUSINESS_ID));
    const emails = norte.map((user) => user.email);
    expect(emails).toContain('admin@norte.local');
    expect(emails).toContain('operador@fleet.local');
    expect(emails).not.toContain('admin@fleet.local');
  });
});
