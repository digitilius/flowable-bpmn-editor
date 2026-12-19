import simpleApproval from './simple-approval.bpmn?raw';
import automated from './automated.bpmn?raw';
import callActivity from './call-activity-multi-instance.bpmn?raw';
import extensionSample from './extension-sample.bpmn?raw';

export type SampleId =
  | 'simple-approval'
  | 'automated'
  | 'call-activity'
  | 'extension';

export const SAMPLE_XML: Record<SampleId, string> = {
  'simple-approval': simpleApproval,
  automated,
  'call-activity': callActivity,
  extension: extensionSample
};