import { Portal } from "@/components/portal";
import { processes } from "@/lib/processes";
import { managedEntry } from "@/lib/managed-content";
import { asReviewedProcess } from "@/lib/reviewed-processes";
import { notFound } from "next/navigation";
export function generateStaticParams() { return processes.map(({slug}) => ({slug})); }
export default async function Page({params}: {params: Promise<{slug:string}>}) {
 const {slug} = await params;
 if(processes.some(p=>p.slug===slug))return <Portal screen="detail" slug={slug}/>;
 if(!/^[a-z0-9][a-z0-9-]{0,149}$/.test(slug))notFound();
 const managed = await managedEntry(`process:${slug}`);
 const process=managed&&asReviewedProcess(slug,managed.data);
 if(!process)notFound();
 return <Portal screen="detail" slug={slug} initialProcess={process}/>;
}
