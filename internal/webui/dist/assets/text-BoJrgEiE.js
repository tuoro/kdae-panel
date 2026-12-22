import{Er as e,Lr as t,Nr as n,Xr as r,_ as i,fr as a,gn as o,hi as s,kr as c,lr as l,mr as u,nn as d,tn as f,wn as p,yn as m,zr as h}from"./index-Dlxb3G16.js";function g(e,t){return c(()=>{for(let n of t)if(e[n]!==void 0)return e[n];return e[t[t.length-1]]})}var _=l(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[a(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),a(`italic`,{fontStyle:`italic`}),a(`underline`,{textDecoration:`underline`}),a(`code`,`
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
 `)]),v={...f.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},y=t({name:`Text`,props:v,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=p(e),r=f(`Typography`,`-text`,_,i,e,t),a=c(()=>{let{depth:t,type:n}=e,i=n==="default"?t===void 0?`textColor`:`textColor${t}Depth`:u(`textColor`,n),{common:{fontWeightStrong:a,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:d,codeBorder:f,[i]:p}}=r.value;return{"--n-bezier":s,"--n-text-color":p,"--n-font-weight-strong":a,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":d,"--n-code-border":f}}),o=n?d(`text`,c(()=>`${e.type[0]}${e.depth||``}`),a,e):void 0;return{mergedClsPrefix:t,compitableTag:g(e,[`as`,`tag`]),cssVars:n?void 0:a,themeClass:o?.themeClass,onRender:o?.onRender}},render(){let{mergedClsPrefix:t}=this;this.onRender?.();let i=[`${t}-text`,this.themeClass,{[`${t}-text--code`]:this.code,[`${t}-text--delete`]:this.delete,[`${t}-text--strong`]:this.strong,[`${t}-text--italic`]:this.italic,[`${t}-text--underline`]:this.underline}],a=this.$slots.default?.();return this.code?(r(),n(`code`,{key:1,class:o(i),style:s(this.cssVars)},[this.delete?(r(),n(`del`,{key:0},[m(()=>a)])):(r(),n(e,{key:1},[m(()=>a)],64))],6)):this.delete?(r(),n(`del`,{key:2,class:o(i),style:s(this.cssVars)},[m(()=>a)],6)):h(this.compitableTag||`span`,{class:i,style:this.cssVars},a)}});export{g as n,y as t};