import {createRoot,type Root} from 'react-dom/client'
import {OrderTracking,type OrderTrackingProps} from '@/components/ui/order-tracking'
const roots=new WeakMap<Element,Root>()
Object.assign(window,{showRoute(el:Element,steps:OrderTrackingProps['steps']){
 let root=roots.get(el)
 if(!root){root=createRoot(el);roots.set(el,root)}
 root.render(<OrderTracking steps={steps}/>)
}})
