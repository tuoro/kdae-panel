import{Cn as e,Dr as t,Fr as n,Jr as r,Lr as i,cr as a,dr as o,en as s,g as c,hn as l,jr as u,pi as d,pr as f,tn as p,vn as m,wr as h}from"./index-B-WChpzn.js";function g(e,n){return t(()=>{for(let t of n)if(e[t]!==void 0)return e[t];return e[n[n.length-1]]})}var _=a(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[o(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),o(`italic`,{fontStyle:`italic`}),o(`underline`,{textDecoration:`underline`}),o(`code`,`
 line-height: 1.4;
 display: inline-block;
 font-family: var(--n-font-famliy-mono);
 transition: 
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 box-sizing: border-box;
 padding: .05em .35em 0 .35em;
 border-radius: var(--n-code-border-radius);
 font-size: .9em;
 color: var(--n-code-text-color);
 background-color: var(--n-code-color);
 border: var(--n-code-border);
 `)]),v={...s.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},y=n({name:`Text`,props:v,setup(n){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=e(n),a=s(`Typography`,`-text`,_,c,n,r),o=t(()=>{let{depth:e,type:t}=n,r=t==="default"?e===void 0?`textColor`:`textColor${e}Depth`:f(`textColor`,t),{common:{fontWeightStrong:i,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:u,codeBorder:d,[r]:p}}=a.value;return{"--n-bezier":s,"--n-text-color":p,"--n-font-weight-strong":i,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":u,"--n-code-border":d}}),l=i?p(`text`,t(()=>`${n.type[0]}${n.depth||``}`),o,n):void 0;return{mergedClsPrefix:r,compitableTag:g(n,[`as`,`tag`]),cssVars:i?void 0:o,themeClass:l?.themeClass,onRender:l?.onRender}},render(){let{mergedClsPrefix:e}=this;this.onRender?.();let t=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],n=this.$slots.default?.();return this.code?(r(),u(`code`,{key:1,class:l(t),style:d(this.cssVars)},[this.delete?(r(),u(`del`,{key:0},[m(()=>n)])):(r(),u(h,{key:1},[m(()=>n)],64))],6)):this.delete?(r(),u(`del`,{key:2,class:l(t),style:d(this.cssVars)},[m(()=>n)],6)):i(this.compitableTag||`span`,{class:t,style:this.cssVars},n)}});export{g as n,y as t};