"use client"
import * as React from "react"
import {CheckCircle2,Circle} from "lucide-react"
import {cn} from "@/lib/utils"
export interface OrderTrackingProps extends React.HTMLAttributes<HTMLDivElement>{
 steps:{name:string;timestamp:string;isCompleted:boolean;current?:boolean}[]
}
export const OrderTracking=React.forwardRef<HTMLDivElement,OrderTrackingProps>(({steps=[],className,...props},ref)=>
<div ref={ref} dir="ltr" className={cn("track flex flex-col",className)} {...props}>
{steps.length?steps.map((s,i)=>{
 const Icon=s.isCompleted?CheckCircle2:Circle
 return <div key={i} className={cn("stop relative flex items-center",s.current&&"now",s.isCompleted&&"complete",steps[i+1]?.isCompleted&&"linked")} title={s.name+" · "+s.timestamp}>
 <Icon size={22} strokeWidth={2.25}/><bdi>{String(i+1).padStart(2,"0")}</bdi>
 <span dir="rtl" className="sr-only">{s.name} {s.timestamp}</span></div>
}):<span className="sr-only">مرحله‌ای ثبت نشده</span>}
</div>)
OrderTracking.displayName="OrderTracking"
