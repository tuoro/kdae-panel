import{Ar as e,Lr as t,Nr as n,Ot as r,Qr as i,Rr as a,b as o,ci as s,cr as c,fr as l,gn as u,jr as d,kr as f,lr as p,mi as m,mr as h,nn as g,nt as _,pn as v,tn as y,tt as b,vr as x,wn as S,yi as C,yn as w}from"./index-P7bOweVW.js";import{i as T}from"./text-BF-_NPW3.js";var E=c([c(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),p(`spin-container`,`
 position: relative;
 `,[p(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[r()])]),p(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),p(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[l(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),p(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),p(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[l(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...y.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,..._,strokeWidth:Number},k=a({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=S(e),r=y(`Spin`,`-spin`,E,o,e,t),i=f(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:i}=r.value,{opacitySpinning:a,color:o,textColor:s}=i;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?v(t):i[h(`size`,t)],"--n-color":o,"--n-text-color":s}}),a=n?g(`spin`,f(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),i,e):void 0,c=T(e,[`spinning`,`show`]),l=m(!1);return s(t=>{let n;if(c.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{l.value=!0},r),t(()=>{clearTimeout(n)});return}}l.value=c.value}),{mergedClsPrefix:t,active:l,mergedStrokeWidth:f(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:n?void 0:i,themeClass:a?.themeClass,onRender:a?.onRender}},render(){let{$slots:r,mergedClsPrefix:a,description:o}=this,s=r.icon&&this.rotate,c=(o||r.description)&&(i(),n(`div`,{class:u(`${a}-spin-description`)},[w(()=>o||r.description?.())],2)),l=r.icon?(i(),n(`div`,{key:1,class:u([`${a}-spin-body`,this.themeClass])},[e(`div`,{class:u([`${a}-spin`,s&&`${a}-spin--rotate`]),style:C(r.default?``:this.cssVars)},[w(()=>r.icon())],6),w(()=>c)],2)):(i(),n(`div`,{key:2,class:u([`${a}-spin-body`,this.themeClass])},[(i(),d(b,{clsPrefix:a,style:C(r.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:u(`${a}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),w(()=>c)],2));return this.onRender?.(),r.default?(i(),n(`div`,{key:3,class:u([`${a}-spin-container`,this.themeClass]),style:C(this.cssVars)},[e(`div`,{class:u([`${a}-spin-content`,this.active&&`${a}-spin-content--spinning`,this.contentClass]),style:C(this.contentStyle)},[w(()=>r.default?.())],6),t(x,{name:`fade-in-transition`},{default:()=>this.active?l:null},1024)],6)):l}});export{k as t};