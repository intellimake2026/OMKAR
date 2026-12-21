import { parseReviewChange, reviewLabels } from '@/lib/review-changes';

export function ReviewChange({value,message}:{value:unknown;message:string}){
 const change=parseReviewChange(value);
 if(!change)return <div className="review-change review-change-note"><strong>Unstructured suggestion</strong><p>{message}</p><small>No before/after comparison was submitted.</small></div>;
 return <section className={`review-change review-change-${change.kind}`} aria-label={`${reviewLabels[change.kind]}: ${change.field}`}>
  <h3>{reviewLabels[change.kind]}: {change.field}</h3>
  {change.family&&<p>Process family: {change.family}</p>}
  {change.before&&<div className="review-value review-before"><strong>{change.kind==='remove'?'Proposed removal':'Previous text (as submitted)'}</strong><p>{change.before}</p></div>}
  {change.after&&<div className="review-value review-after"><strong>{change.kind==='add'?'Proposed addition':'Proposed replacement'}</strong><p>{change.after}</p></div>}
  <p><strong>Contributor notes and sources:</strong> {message}</p>
 </section>;
}
