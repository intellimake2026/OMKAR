export type ReviewKind = 'add' | 'edit' | 'remove';
export type ReviewChange = { kind: ReviewKind; field: string; before?: string; after?: string };
export const reviewKinds = ['add', 'edit', 'remove'] as const;
export const reviewLabels: Record<ReviewKind, string> = { add: 'Addition', edit: 'Edit', remove: 'Removal' };
export const reportStatuses = ['open', 'approved', 'resolved', 'dismissed'] as const;
export type ReportStatus = typeof reportStatuses[number];

export function parseReviewChange(value: unknown): ReviewChange | undefined {
 if (typeof value !== 'object' || value === null || Array.isArray(value)) return;
 const {kind, field, before, after} = value as Record<string, unknown>;
 const label = typeof field === 'string' && field.length <= 200 ? field.trim() : '';
 const from = typeof before === 'string' && before.length <= 5000 ? before.trim() : '';
 const to = typeof after === 'string' && after.length <= 5000 ? after.trim() : '';
 if (!label) return;
 if (kind === 'add' && to && !from) return {kind, field: label, after: to};
 if (kind === 'remove' && from && !to) return {kind, field: label, before: from};
 if (kind === 'edit' && from && to && from !== to) return {kind, field: label, before: from, after: to};
}
