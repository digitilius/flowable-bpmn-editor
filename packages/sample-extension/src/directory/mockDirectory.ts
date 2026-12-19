import type { DirectoryService, DirectoryUser } from './types.js';

const USERS: DirectoryUser[] = [
  { id: 'jdoe', label: 'Jane Doe' },
  { id: 'jsmith', label: 'John Smith' },
  { id: 'adev', label: 'Alex Developer' }
];

export const mockDirectoryService: DirectoryService = {
  async listUsers() {
    await new Promise((r) => setTimeout(r, 50));
    return USERS;
  }
};

export function createFailingDirectoryService(
  message = 'Directory unavailable'
): DirectoryService {
  return {
    async listUsers() {
      await new Promise((r) => setTimeout(r, 10));
      throw new Error(message);
    }
  };
}

export function createSlowDirectoryService(): DirectoryService {
  return {
    async listUsers() {
      await new Promise((r) => setTimeout(r, 500));
      return USERS;
    }
  };
}