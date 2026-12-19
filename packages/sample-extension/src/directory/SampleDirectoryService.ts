import type { DirectoryService, DirectoryServiceFactory } from './types.js';

type SelectOption = { value: string; label: string };

/**
 * Injects app directory data into the properties panel (loaded async with states).
 */
export class SampleDirectoryService implements DirectoryService {
  private cache: SelectOption[] | null = null;
  private loading: Promise<SelectOption[]> | null = null;
  private error: string | null = null;

  constructor(private readonly factory: DirectoryServiceFactory) {}

  getOptions(): SelectOption[] {
    void this.ensureLoaded();
    if (this.error) {
      return [{ value: '', label: `⚠ ${this.error}` }];
    }
    if (!this.cache) {
      return [{ value: '', label: '… loading directory …' }];
    }
    return [{ value: '', label: '— not assigned —' }, ...this.cache];
  }

  resolveLabel(id: string): string {
    if (!id) {
      return '';
    }
    const match = this.cache?.find((o) => o.value === id);
    return match?.label ?? id;
  }

  async listUsers() {
    const service = this.factory();
    if (!service) {
      throw new Error('Directory provider is not configured');
    }
    const users = await service.listUsers();
    this.cache = users.map((u) => ({ value: u.id, label: u.label }));
    this.error = null;
    return users;
  }

  private ensureLoaded(): void {
    if (this.cache || this.loading) {
      return;
    }

    this.loading = this.listUsers()
      .then((users) => {
        this.cache = users.map((u) => ({ value: u.id, label: u.label }));
        this.error = null;
        return this.cache;
      })
      .catch((err: Error) => {
        this.error = err.message ?? 'Failed to load directory';
        this.cache = null;
        return [];
      })
      .finally(() => {
        this.loading = null;
      });
  }
}

export function createSampleDirectoryModule(factory: DirectoryServiceFactory) {
  const service = new SampleDirectoryService(factory);
  return {
    __init__: ['sampleDirectoryService'],
    sampleDirectoryService: ['value', service]
  };
}