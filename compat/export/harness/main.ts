import { createSampleExtension } from '@flowable-bpmn-editor/sample-extension';
import { FlowableBpmnEditor } from '@digitilius/flowable-bpmn-editor';

import automatedXml from '../../../apps/demo/src/samples/automated.bpmn?raw';
import callActivityXml from '../../../apps/demo/src/samples/call-activity-multi-instance.bpmn?raw';
import extensionXml from '../../../apps/demo/src/samples/extension-sample.bpmn?raw';
import simpleApprovalXml from '../../../apps/demo/src/samples/simple-approval.bpmn?raw';

const SAMPLES: Array<{
  id: string;
  xml: string;
  extended?: boolean;
  edit?: (editor: FlowableBpmnEditor) => void;
}> = [
  {
    id: 'demo-simple-approval',
    xml: simpleApprovalXml
  },
  {
    id: 'demo-automated',
    xml: automatedXml,
    edit: (editor) => {
      const registry = editor.get<{ get: (id: string) => { businessObject: object } }>(
        'elementRegistry'
      );
      const commandStack = editor.get<{ execute: (cmd: string, ctx: object) => void }>(
        'commandStack'
      );
      const sync = registry.get('syncTask');
      commandStack.execute('element.updateModdleProperties', {
        element: sync,
        moddleElement: sync.businessObject,
        properties: {
          class: undefined,
          expression: '${42}'
        }
      });
    }
  },
  {
    id: 'demo-call-activity',
    xml: callActivityXml,
    edit: (editor) => {
      const registry = editor.get<{ get: (id: string) => unknown }>('elementRegistry');
      const commandStack = editor.get<{ execute: (cmd: string, ctx: object) => void }>(
        'commandStack'
      );
      const sub = registry.get('miSub') as {
        businessObject: { loopCharacteristics?: object };
      };
      const loop = sub.businessObject.loopCharacteristics;
      if (!loop) {
        throw new Error('miSub missing multiInstanceLoopCharacteristics');
      }
      commandStack.execute('element.updateModdleProperties', {
        element: sub,
        moddleElement: loop,
        properties: {
          collection: '${["a","b"]}'
        }
      });
    }
  },
  {
    id: 'demo-extension',
    xml: extensionXml,
    extended: true,
    edit: (editor) => {
      const registry = editor.get<{ get: (id: string) => { businessObject: object } }>(
        'elementRegistry'
      );
      const commandStack = editor.get<{ execute: (cmd: string, ctx: object) => void }>(
        'commandStack'
      );
      const task = registry.get('assignTask');
      commandStack.execute('element.updateModdleProperties', {
        element: task,
        moddleElement: task.businessObject,
        properties: {
          directoryUserId: 'jsmith',
          directoryUserLabel: 'John Smith',
          assignee: '${jsmith}'
        }
      });
    }
  }
];

async function roundTripSample(sample: (typeof SAMPLES)[number]): Promise<{
  unedited: string;
  edited: string;
}> {
  const canvas = document.getElementById('canvas')!;
  const properties = document.getElementById('properties')!;
  canvas.replaceChildren();
  properties.replaceChildren();

  const extension = sample.extended
    ? createSampleExtension()
    : { additionalModules: undefined, moddleExtensions: undefined };

  const editor = new FlowableBpmnEditor({
    container: canvas,
    propertiesPanelContainer: properties,
    additionalModules: extension.additionalModules,
    moddleExtensions: extension.moddleExtensions
  });

  const imp = await editor.importXML(sample.xml);
  if (imp.errors.length) {
    editor.destroy();
    throw new Error(`${sample.id} import failed: ${JSON.stringify(imp.errors)}`);
  }

  const unedited = await editor.exportXML({ format: true });

  if (sample.edit) {
    sample.edit(editor);
  }

  const edited = await editor.exportXML({ format: true });
  editor.destroy();

  return { unedited, edited };
}

async function exportAll(): Promise<Record<string, { unedited: string; edited: string }>> {
  const out: Record<string, { unedited: string; edited: string }> = {};
  for (const sample of SAMPLES) {
    out[sample.id] = await roundTripSample(sample);
  }
  return out;
}

(window as unknown as { __exportRoundtrips: typeof exportAll }).__exportRoundtrips = exportAll;