import {processes} from './processes';
import {managedEntry} from './managed-content';
import {customProcess} from './custom-process';
export async function findProcess(slug:string){const base=processes.find(p=>p.slug===slug);if(base)return base;const saved=await managedEntry(`process:${slug}`);return saved?customProcess(`process:${slug}`,saved.data):null;}
