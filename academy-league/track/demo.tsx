import {OrderTracking} from "@/components/ui/order-tracking"
export function OrderTrackingDemo(){return <OrderTracking steps={["غلطشو پیدا کن","طراحی سؤال","سؤال طلایی روز"].map((name,i)=>({name,timestamp:["09:25","16:15","16:25"][i],isCompleted:i===0,current:i===1}))}/>}
