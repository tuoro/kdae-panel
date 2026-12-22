import{Ar as e,Br as t,Dn as n,Dr as r,Mn as i,Pr as a,Rr as o,Sn as s,Vr as c,Zr as l,_r as u,fr as d,h as f,hi as p,hr as m,in as h,rn as g,w as _,yn as v}from"./index-6tnULBUj.js";function y(t,n){return e(()=>{for(let e of n)if(t[e]!==void 0)return t[e];return t[n[n.length-1]]})}var b=/^(\d|\.)+$/,x=/(\d|\.)+/;function S(e,{c:t=1,offset:n=0,attachPx:r=!0}={}){if(typeof e==`number`){let r=(e+n)*t;return r===0?`0`:`${r}px`}if(typeof e==`string`){if(b.test(e)){let i=(Number(e)+n)*t;return r?i===0?`0`:`${i}px`:`${i}`}{let r=x.exec(e);return r?e.replace(x,String((Number(r[0])+n)*t)):e}}return e}function C(){let e=c(_,null);return e===null&&i(`use-message`,"No outer <n-message-provider /> founded. See prerequisite in https://www.naiveui.com/en-US/os-theme/components/message for more details. If you want to use `useMessage` outside setup, please check https://www.naiveui.com/zh-CN/os-theme/components/message#Q-&-A."),e}var w=d(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[m(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),m(`italic`,{fontStyle:`italic`}),m(`underline`,{textDecoration:`underline`}),m(`code`,`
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
 `)]),T={...g.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},E=o({name:`Text`,props:T,setup(t){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=n(t),a=g(`Typography`,`-text`,w,f,t,r),o=e(()=>{let{depth:e,type:n}=t,r=n==="default"?e===void 0?`textColor`:`textColor${e}Depth`:u(`textColor`,n),{common:{fontWeightStrong:i,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:d,codeBorder:f,[r]:p}}=a.value;return{"--n-bezier":s,"--n-text-color":p,"--n-font-weight-strong":i,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":d,"--n-code-border":f}}),s=i?h(`text`,e(()=>`${t.type[0]}${t.depth||``}`),o,t):void 0;return{mergedClsPrefix:r,compitableTag:y(t,[`as`,`tag`]),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:e}=this;this.onRender?.();let n=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],i=this.$slots.default?.();return this.code?(l(),a(`code`,{key:1,class:v(n),style:p(this.cssVars)},[this.delete?(l(),a(`del`,{key:0},[s(()=>i)])):(l(),a(r,{key:1},[s(()=>i)],64))],6)):this.delete?(l(),a(`del`,{key:2,class:v(n),style:p(this.cssVars)},[s(()=>i)],6)):t(this.compitableTag||`span`,{class:n,style:this.cssVars},i)}});export{y as i,C as n,S as r,E as t};