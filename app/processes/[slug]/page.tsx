import {findProcess} from '@/lib/find-process';
import { Portal } from "@/components/portal";
import { processes } from "@/lib/processes";
import { notFound } from "next/navigation";
export const revalidate=0;
export function generateStaticParams() { return processes.map(({slug}) => ({slug})); }
export default async function Page({params}: {params: Promise<{slug:string}>}) {
 const {slug} = await params;
 if (!(await findProcess(slug))) notFound();
 return <Portal screen="detail" slug={slug} />;
}
