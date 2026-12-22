export const reportStatuses=['open','approved','resolved','dismissed'] as const;
export type ReportStatus=typeof reportStatuses[number];
export const reportStatusLabels:Record<ReportStatus,string>={open:'Pending review',approved:'Approved · awaiting content update',resolved:'Resolved',dismissed:'Not accepted'};
export function reportStatusLabel(status:string){return reportStatusLabels[status as ReportStatus]??status;}
