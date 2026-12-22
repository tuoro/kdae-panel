import{Ar as e,Br as t,Dn as n,Dr as r,Pr as i,Rr as a,Sn as o,Ur as s,Zr as c,_r as l,dr as u,fr as d,gn as f,ln as p,rn as m,sn as h,tt as g}from"./index-DgxQ260-.js";var _=!1,v={name:`Skeleton`,common:h,self:function(e){let{heightSmall:t,heightMedium:n,heightLarge:r,borderRadius:i}=e;return{color:`#eee`,colorEnd:`#ddd`,borderRadius:i,heightSmall:t,heightMedium:n,heightLarge:r}}},y=u([d(`skeleton`,`
 height: 1em;
 width: 100%;
 transition:
 --n-color-start .3s var(--n-bezier),
 --n-color-end .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 animation: 2s skeleton-loading infinite cubic-bezier(0.36, 0, 0.64, 1);
 background-color: var(--n-color-start);
 `),u(`@keyframes skeleton-loading`,`
 0% {
 background: var(--n-color-start);
 }
 40% {
 background: var(--n-color-end);
 }
 80% {
 background: var(--n-color-start);
 }
 100% {
 background: var(--n-color-start);
 }
 `)]),b={...m.props,text:Boolean,round:Boolean,circle:Boolean,height:[String,Number],width:[String,Number],size:String,repeat:{type:Number,default:1},animated:{type:Boolean,default:!0},sharp:{type:Boolean,default:!0}},x=a({name:`Skeleton`,inheritAttrs:!1,props:b,setup(t){if(g&&window.CSS&&!_&&(_=!0,`registerProperty`in window?.CSS))try{CSS.registerProperty({name:`--n-color-start`,syntax:`<color>`,inherits:!1,initialValue:`#0000`}),CSS.registerProperty({name:`--n-color-end`,syntax:`<color>`,inherits:!1,initialValue:`#0000`})}catch{}let{mergedClsPrefixRef:r,mergedComponentPropsRef:i}=n(t),a=e(()=>t.size||i?.value?.Skeleton?.size),o=m(`Skeleton`,`-skeleton`,y,v,t,r);return{mergedClsPrefix:r,style:e(()=>{let e=o.value,{common:{cubicBezierEaseInOut:n}}=e,r=e.self,{color:i,colorEnd:s,borderRadius:c}=r,u,{circle:d,sharp:p,round:m,width:h,height:g,text:_,animated:v}=t,y=a.value;y!==void 0&&(u=r[l(`height`,y)]);let b=d?h??g??u:h,x=(d?h??g:g)??u;return{display:_?`inline-block`:``,verticalAlign:_?`-0.125em`:``,borderRadius:d?`50%`:m?`4096px`:p?``:c,width:typeof b==`number`?f(b):b,height:typeof x==`number`?f(x):x,animation:v?``:`none`,"--n-bezier":n,"--n-color-start":i,"--n-color-end":s}})}},render(){let{repeat:e,style:n,mergedClsPrefix:a,$attrs:l}=this,u=t(`div`,s({class:`${a}-skeleton`,style:n},l));return e>1?(c(),i(r,{key:1},[o(()=>p(e,null).map(e=>[u,`
`]))],64)):u}});export{x as t};