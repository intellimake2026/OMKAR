import {Portal} from '@/components/portal';
import {lessons} from '@/lib/learning';
import {notFound} from 'next/navigation';
export function generateStaticParams(){return [...lessons.map(l=>({lesson:l.slug})),{lesson:'bicycle'},{lesson:'challenges'}];}
export default async function Page({params}:{params:Promise<{lesson:string}>}){const {lesson}=await params;if(![...lessons.map(l=>l.slug),'bicycle','challenges'].includes(lesson))notFound();return <Portal screen="learn" slug={lesson}/>;}
