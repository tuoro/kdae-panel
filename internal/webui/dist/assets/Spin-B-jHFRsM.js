import{Ar as e,Ir as t,Lr as n,Nr as r,Ot as i,Zr as a,_i as o,b as s,cr as c,fi as l,fr as u,gn as d,jr as f,kr as p,lr as m,mr as h,nn as g,nt as _,oi as v,pn as y,tn as b,tt as x,vr as S,wn as C,yn as w}from"./index-TmfELoLP.js";import{n as T}from"./text-Dwc4MKZD.js";var E=c([c(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),m(`spin-container`,`
 position: relative;
 `,[m(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[i()])]),m(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),m(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[u(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),m(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),m(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[u(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...b.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,..._,strokeWidth:Number},k=n({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=C(e),r=b(`Spin`,`-spin`,E,s,e,t),i=p(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:i}=r.value,{opacitySpinning:a,color:o,textColor:s}=i;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?y(t):i[h(`size`,t)],"--n-color":o,"--n-text-color":s}}),a=n?g(`spin`,p(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),i,e):void 0,o=T(e,[`spinning`,`show`]),c=l(!1);return v(t=>{let n;if(o.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{c.value=!0},r),t(()=>{clearTimeout(n)});return}}c.value=o.value}),{mergedClsPrefix:t,active:c,mergedStrokeWidth:p(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:n?void 0:i,themeClass:a?.themeClass,onRender:a?.onRender}},render(){let{$slots:n,mergedClsPrefix:i,description:s}=this,c=n.icon&&this.rotate,l=(s||n.description)&&(a(),r(`div`,{class:d(`${i}-spin-description`)},[w(()=>s||n.description?.())],2)),u=n.icon?(a(),r(`div`,{key:1,class:d([`${i}-spin-body`,this.themeClass])},[e(`div`,{class:d([`${i}-spin`,c&&`${i}-spin--rotate`]),style:o(n.default?``:this.cssVars)},[w(()=>n.icon())],6),w(()=>l)],2)):(a(),r(`div`,{key:2,class:d([`${i}-spin-body`,this.themeClass])},[(a(),f(x,{clsPrefix:i,style:o(n.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:d(`${i}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),w(()=>l)],2));return this.onRender?.(),n.default?(a(),r(`div`,{key:3,class:d([`${i}-spin-container`,this.themeClass]),style:o(this.cssVars)},[e(`div`,{class:d([`${i}-spin-content`,this.active&&`${i}-spin-content--spinning`,this.contentClass]),style:o(this.contentStyle)},[w(()=>n.default?.())],6),t(S,{name:`fade-in-transition`},{default:()=>this.active?u:null},1024)],6)):u}});export{k as t};