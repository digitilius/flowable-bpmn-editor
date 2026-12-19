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
  const commandStack = useService('commandStack');
  const translate = useService('translate');
  const directory = useService('sampleDirectoryService') as SampleDirectoryService;

  const bo = element.businessObject;
  const currentId = (bo.directoryUserId as string | undefined) ?? '';

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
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
    getValue: () => currentId,
    setValue: (value: string) => {
      if (status !== 'ready') {
        return;
      }
      const label = directory.resolveLabel(value);
      commandStack.execute('element.updateModdleProperties', {
        element,
        moddleElement: bo,
        properties: {
          directoryUserId: value || undefined,
          directoryUserLabel: label || undefined,
          assignee: value ? `\${${value}}` : undefined
        }
      });
    }
  });
}