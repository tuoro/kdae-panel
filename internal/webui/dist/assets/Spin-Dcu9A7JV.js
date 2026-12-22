import{Ar as e,Cn as t,Dt as n,Fr as r,Ir as i,Mr as a,Or as o,Yr as s,_r as c,cr as l,dr as u,en as d,et as f,fn as p,hn as m,ii as h,kr as g,li as _,pi as v,pr as y,sr as b,tn as x,tt as S,vn as C,y as w}from"./index-DERPgnUh.js";import{r as T}from"./text-B0A7pVqE.js";var E=b([b(`@keyframes spin-rotate`,`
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
 `)])]),D={small:20,medium:18,large:16},O={...d.props,contentClass:String,contentStyle:[Object,String],description:String,size:{type:[String,Number],default:`medium`},show:{type:Boolean,default:!0},rotate:{type:Boolean,default:!0},spinning:{type:Boolean,validator:()=>!0,default:void 0},delay:Number,...S,strokeWidth:Number},k=i({name:`Spin`,props:O,slots:Object,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:r}=t(e),i=d(`Spin`,`-spin`,E,w,e,n),a=o(()=>{let{size:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=i.value,{opacitySpinning:a,color:o,textColor:s}=r;return{"--n-bezier":n,"--n-opacity-spinning":a,"--n-size":typeof t==`number`?p(t):r[y(`size`,t)],"--n-color":o,"--n-text-color":s}}),s=r?x(`spin`,o(()=>{let{size:t}=e;return typeof t==`number`?String(t):t[0]}),a,e):void 0,c=T(e,[`spinning`,`show`]),l=_(!1);return h(t=>{let n;if(c.value){let{delay:r}=e;if(r){n=window.setTimeout(()=>{l.value=!0},r),t(()=>{clearTimeout(n)});return}}l.value=c.value}),{mergedClsPrefix:n,active:l,mergedStrokeWidth:o(()=>{let{strokeWidth:t}=e;if(t!==void 0)return t;let{size:n}=e;return D[typeof n==`number`?`medium`:n]}),cssVars:r?void 0:a,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{$slots:t,mergedClsPrefix:n,description:i}=this,o=t.icon&&this.rotate,l=(i||t.description)&&(s(),a(`div`,{class:m(`${n}-spin-description`)},[C(()=>i||t.description?.())],2)),u=t.icon?(s(),a(`div`,{key:1,class:m([`${n}-spin-body`,this.themeClass])},[g(`div`,{class:m([`${n}-spin`,o&&`${n}-spin--rotate`]),style:v(t.default?``:this.cssVars)},[C(()=>t.icon())],6),C(()=>l)],2)):(s(),a(`div`,{key:2,class:m([`${n}-spin-body`,this.themeClass])},[(s(),e(f,{clsPrefix:n,style:v(t.default?``:this.cssVars),stroke:this.stroke,"stroke-width":this.mergedStrokeWidth,radius:this.radius,scale:this.scale,class:m(`${n}-spin`)},null,8,[`clsPrefix`,`style`,`stroke`,`stroke-width`,`radius`,`scale`,`class`])),C(()=>l)],2));return this.onRender?.(),t.default?(s(),a(`div`,{key:3,class:m([`${n}-spin-container`,this.themeClass]),style:v(this.cssVars)},[g(`div`,{class:m([`${n}-spin-content`,this.active&&`${n}-spin-content--spinning`,this.contentClass]),style:v(this.contentStyle)},[C(()=>t.default?.())],6),r(c,{name:`fade-in-transition`},{default:()=>this.active?u:null},1024)],6)):u}});export{k as t};