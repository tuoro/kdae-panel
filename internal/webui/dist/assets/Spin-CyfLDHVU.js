import{Cn as e,Dr as t,Dt as n,Fr as r,Jr as i,Or as a,Pr as o,_r as s,ci as c,cr as l,dr as u,en as d,et as f,fi as p,fn as m,hn as h,jr as g,kr as _,pr as v,ri as y,sr as b,tn as x,tt as S,vn as C,y as w}from"./index-Bqj4be9o.js";import{r as T}from"./text-ByMlmMBs.js";var E=b([b(`@keyframes spin-rotate`,`
 from {
 transform: rotate(0);
 }
 to {
 transform: rotate(360deg);
 }
 `),l(`spin-container`,`
 position: relative;
 `,[l(`spin-body`,`
 position: absolute;
 top: 50%;
 left: 50%;
 transform: translateX(-50%) translateY(-50%);
 `,[n()])]),l(`spin-body`,`
 display: inline-flex;
 align-items: center;
 justify-content: center;
 flex-direction: column;
 `),l(`spin`,`
 display: inline-flex;
 height: var(--n-size);
 width: var(--n-size);
 font-size: var(--n-size);
 color: var(--n-color);
 `,[u(`rotate`,`
 animation: spin-rotate 2s linear infinite;
 `)]),l(`spin-description`,`
 display: inline-block;
 font-size: var(--n-font-size);
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 margin-top: 8px;
 `),l(`spin-content`,`
 opacity: 1;
 transition: opacity .3s var(--n-bezier);
 pointer-events: all;
 `,[u(`spinning`,`
 user-select: none;
 -webkit-user-select: none;
 pointer-events: none;
 opacity: var(--n-opacity-spinning);
 `)])]),D={small:20,medium:18,large:16},O={...d.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...S,strokeWidth:Number},k=r({name:`Spin`,props:O,slots:Object,setup(n){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=e(n),a=d(`Spin`,`-spin`,E,w,n,r),o=t(()=>{let{size:e}=n,{common:{cubicBezierEaseInOut:t},self:r}=a.value,{opacitySpinning:i,color:o,textColor:s}=r;return{"--n-bezier":t,"--n-opacity-spinning":i,"--n-size":typeof e==`number`?m(e):r[v(`size`,e)],"--n-color":o,"--n-text-color":s}}),s=i?x(`spin`,t(()=>{let{size:e}=n;return typeof e==`number`?String(e):e[0]}),o,n):void 0,l=T(n,[`spinning`,`show`]),u=c(!1);return y(e=>{let t;if(l.value){let{delay:r}=n;if(r){t=window.setTimeout(()=>{u.value=!0},r),e(()=>{clearTimeout(t)});return}}u.value=l.value}),{mergedClsPrefix:r,active:u,mergedStrokeWidth:t(()=>{let{strokeWidth:e}=n;if(e!==void 0)return e;let{size:t}=n;return D[typeof t==`number`?`medium`:t]}),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:e,mergedClsPrefix:t,description:n}=this,r=e.icon&&this.rotate,c=(n||e.description)&&(i(),g(`div`,{class:h(`${t}-spin-description`)},[C(()=>n||e.description?.())],2)),l=e.icon?(i(),g(`div`,{key:1,class:h([`${t}-spin-body`,this.themeClass])},[a(`div`,{class:h([`${t}-spin`,r&&`${t}-spin--rotate`]),style:p(e.default?``:this.cssVars)},[C(()=>e.icon())],6),C(()=>c)],2)):(i(),g(`div`,{key:2,class:h([`${t}-spin-body`,this.themeClass])},[(i(),_(f,{clsPrefix:t,style:p(e.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:h(`${t}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),C(()=>c)],2));return this.onRender?.(),e.default?(i(),g(`div`,{key:3,class:h([`${t}-spin-container`,this.themeClass]),style:p(this.cssVars)},[a(`div`,{class:h([`${t}-spin-content`,this.active&&`${t}-spin-content--spinning`,this.contentClass]),style:p(this.contentStyle)},[C(()=>e.default?.())],6),o(s,{name:`fade-in-transition`},{default:()=>this.active?l:null},1024)],6)):l}});export{k as t};