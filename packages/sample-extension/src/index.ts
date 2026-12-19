import type { ModuleDeclaration } from 'didi';

import appDescriptor from './moddle/app.json';

import { AppCleanupBehaviorModule } from './behaviors/AppCleanupBehavior.js';
import {
  createSampleDirectoryModule,
  SampleDirectoryService
} from './directory/SampleDirectoryService.js';
import {
  createFailingDirectoryService,
  createSlowDirectoryService,
  mockDirectoryService
} from './directory/mockDirectory.js';
import type { DirectoryServiceFactory } from './directory/types.js';
import { createAppPaletteProviderModule } from './palette/AppPaletteProvider.js';
import { DirectoryAssignmentProviderModule } from './properties/DirectoryAssignmentProvider.js';

export interface SampleExtensionOptions {
  /** Resolves the directory service (e.g. from editor dataProviders). */
  getDirectory?: DirectoryServiceFactory;
  /** Palette entry ids to hide (demonstrates filtering). */
  hiddenPaletteEntries?: string[];
}

export interface SampleExtensionBundle {
  additionalModules: ModuleDeclaration[];
  moddleExtensions: Record<string, object>;
}

export function createSampleExtension(
  options: SampleExtensionOptions = {}
): SampleExtensionBundle {
  const getDirectory: DirectoryServiceFactory =
    options.getDirectory ?? (() => mockDirectoryService);

  return {
    moddleExtensions: {
      app: appDescriptor as object
    },
    additionalModules: [
      createSampleDirectoryModule(getDirectory),
      DirectoryAssignmentProviderModule,
      createAppPaletteProviderModule({
        hiddenPaletteEntries: options.hiddenPaletteEntries
      }),
      AppCleanupBehaviorModule
    ]
  };
}

export {
  mockDirectoryService,
  createFailingDirectoryService,
  createSlowDirectoryService,
  SampleDirectoryService,
  appDescriptor
};