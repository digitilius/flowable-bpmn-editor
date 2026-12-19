import { describe, expect, it } from 'vitest';

import { createFailingDirectoryService, mockDirectoryService } from '../../src/directory/mockDirectory.js';
import appDescriptor from '../../src/moddle/app.json';

describe('sample extension building blocks', () => {
  it('defines app moddle attributes', () => {
    const json = JSON.stringify(appDescriptor);
    expect(json).toContain('directoryUserId');
    expect(json).toContain('applicationTaskKind');
  });

  it('mock directory returns users', async () => {
    const users = await mockDirectoryService.listUsers();
    expect(users.length).toBeGreaterThan(0);
  });

  it('failing directory throws', async () => {
    await expect(createFailingDirectoryService().listUsers()).rejects.toThrow();
  });
});