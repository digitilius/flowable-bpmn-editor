import { jsx } from '@bpmn-io/properties-panel/preact/jsx-runtime';
import { useEffect, useState } from '@bpmn-io/properties-panel/preact/hooks';

import { SelectEntry } from '@bpmn-io/properties-panel';

import { useService } from 'bpmn-js-properties-panel';

import type { SampleDirectoryService } from '../directory/SampleDirectoryService.js';

export function DirectoryUserSelect(props: {
  element: { businessObject: Record<string, unknown> };
  id: string;
}) {
  const { element, id } = props;
  const modeling = useService('modeling') as {
    updateProperties: (el: unknown, props: Record<string, unknown>) => void;
  };
  const eventBus = useService('eventBus') as {
    on: (e: string, p: number, fn: () => void) => void;
    off: (e: string, fn: () => void) => void;
  };
  const translate = useService('translate');
  const directory = useService('sampleDirectoryService') as SampleDirectoryService;

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [, setRevision] = useState(0);
  const [options, setOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');

    directory
      .listUsers()
      .then((users) => {
        if (cancelled) {
          return;
        }
        setOptions([
          { value: '', label: translate('— not assigned —') },
          ...users.map((u) => ({ value: u.id, label: u.label }))
        ]);
        setErrorMessage(null);
        setStatus('ready');
      })
      .catch((err: Error) => {
        if (cancelled) {
          return;
        }
        setErrorMessage(err.message ?? 'Directory unavailable');
        setOptions([{ value: '', label: translate('Directory unavailable') }]);
        setStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [directory, translate]);

  useEffect(() => {
    const bump = () => setRevision((n) => n + 1);
    eventBus.on('commandStack.changed', 500, bump);
    return () => eventBus.off('commandStack.changed', bump);
  }, [eventBus]);

  const getOptions = () => {
    if (status === 'loading') {
      return [{ value: '', label: translate('Loading directory…') }];
    }
    if (status === 'error') {
      return [
        {
          value: '',
          label: errorMessage ?? translate('Directory unavailable')
        }
      ];
    }
    return options;
  };

  return jsx(SelectEntry, {
    id,
    element,
    label: translate('Directory user'),
    disabled: status !== 'ready',
    getOptions,
    getValue: () =>
      (element.businessObject.directoryUserId as string | undefined) ?? '',
    setValue: (value: string) => {
      if (status !== 'ready') {
        return;
      }
      const label = directory.resolveLabel(value);
      modeling.updateProperties(element, {
        directoryUserId: value || undefined,
        directoryUserLabel: label || undefined,
        assignee: value ? `\${${value}}` : undefined
      });
    }
  });
}