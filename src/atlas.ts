// Which atlas this page is.
export const ATLAS = { id: 'dfa', name: 'Data Flow Atlas', drop: [] as string[] };
import base from './modules/dfa/sample.json';
import extra from './modules/dfa/sample-extra.json';
export const SAMPLE = { ...base, ...extra };
