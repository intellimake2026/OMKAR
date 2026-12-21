export type ReviewKind = 'add' | 'edit' | 'remove';
export const processFamilies = ['Subtractive Manufacturing', 'Additive Manufacturing', 'Forming', 'Casting', 'Joining', 'Surface Engineering & Finishing', 'Heat Treatment', 'Hybrid Processes'] as const;
export type ReviewChange = { kind: ReviewKind; field: string; before?: string; after?: string; scope?: 'new-process'; family?: typeof processFamilies[number] };
export function slugifyProcessName(name:string){return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,150).replace(/-$/,'');}
export const reviewKinds = ['add', 'edit', 'remove'] as const;
export const reviewLabels: Record<ReviewKind, string> = { add: 'Addition', edit: 'Edit', remove: 'Removal' };
export const reportStatuses = ['open', 'approved', 'resolved', 'dismissed'] as const;
export type ReportStatus = typeof reportStatuses[number];

export function parseReviewChange(value: unknown): ReviewChange | undefined {
 if (typeof value !== 'object' || value === null || Array.isArray(value)) return;
 const {kind, field, before, after, scope, family} = value as Record<string, unknown>;
 const label = typeof field === 'string' && field.length <= 200 ? field.trim() : '';
 const from = typeof before === 'string' && before.length <= 5000 ? before.trim() : '';
 const to = typeof after === 'string' && after.length <= 5000 ? after.trim() : '';
 if (!label) return;
 if (scope !== undefined) {
  if (scope === 'new-process' && kind === 'add' && to && !from && slugifyProcessName(label) && processFamilies.some(f=>f===family)) return {kind, field:label, after:to, scope, family:family as ReviewChange['family']};
  return;
 }
 if (kind === 'add' && to && !from) return {kind, field: label, after: to};
 if (kind === 'remove' && from && !to) return {kind, field: label, before: from};
 if (kind === 'edit' && from && to && from !== to) return {kind, field: label, before: from, after: to};
}

// Require exactly one occurrence when updating current content. Never guess which
// occurrence to replace or publish an edit whose quoted text changed in the meantime.
export function applyReviewChange(current: string, change: ReviewChange): string | undefined {
 if (change.kind==='add') {
  if (!change.after || current.includes(change.after)) return;
  return current ? current + '\n\n' + change.after : change.after;
 }
 const before=change.before;
 if (!before) return;
 const start=current.indexOf(before);
 if(start<0 || current.indexOf(before,start+1)>=0) return;
 return (current.slice(0,start)+(change.after??'')+current.slice(start+before.length)).trim();
}

export function reviewField(field:string) {
 const key=field.trim().toLowerCase();
 if(key==='full overview'||key==='summary')return 'summary';
 if(key==='description'||key==='description / mechanism')return 'description';
 if(key==='process document'||key==='process document (markdown)'||key==='markdown')return 'markdown';
}
