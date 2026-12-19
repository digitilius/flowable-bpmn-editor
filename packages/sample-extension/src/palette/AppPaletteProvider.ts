class AppPaletteProvider {
  static $inject = [
    'palette',
    'create',
    'elementFactory',
    'translate',
    'config.sampleExtension'
  ];

  constructor(
    palette: { registerProvider: (p: number, provider: unknown) => void },
    private readonly create: unknown,
    private readonly elementFactory: {
      createShape(attrs: object): unknown;
    },
    private readonly translate: (key: string) => string,
    private readonly config: { hiddenPaletteEntries?: string[] }
  ) {
    palette.registerProvider(2000, this);
  }

  getPaletteEntries() {
    const { create, elementFactory, translate } = this;
    const hidden = new Set(this.config?.hiddenPaletteEntries ?? []);

    function createAppNotificationTask(event: Event) {
      const shape = elementFactory.createShape({
        type: 'bpmn:ServiceTask',
        applicationTaskKind: 'app-notification',
        class: 'com.example.AppNotificationDelegate'
      });

      (create as { start: (event: Event, shape: unknown) => void }).start(
        event,
        shape
      );
    }

    const entries: Record<string, object> = {
      'create.app-notification-task': {
        group: 'activity',
        className: 'bpmn-icon-service-task',
        title: translate('Create App Notification Task'),
        action: {
          dragstart: createAppNotificationTask,
          click: createAppNotificationTask
        }
      }
    };

    for (const key of hidden) {
      delete entries[key];
    }

    return entries;
  }
}

export const AppPaletteProviderModule = {
  __init__: ['appPaletteProvider'],
  appPaletteProvider: ['type', AppPaletteProvider],
  'config.sampleExtension': ['value', {}]
};

export function createAppPaletteProviderModule(options?: {
  hiddenPaletteEntries?: string[];
}) {
  return {
    __init__: AppPaletteProviderModule.__init__,
    appPaletteProvider: AppPaletteProviderModule.appPaletteProvider,
    'config.sampleExtension': ['value', options ?? {}]
  };
}