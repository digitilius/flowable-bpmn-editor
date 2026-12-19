export interface DirectoryUser {
  id: string;
  label: string;
}

export interface DirectoryService {
  listUsers(): Promise<DirectoryUser[]>;
}

export type DirectoryServiceFactory = () => DirectoryService | undefined;