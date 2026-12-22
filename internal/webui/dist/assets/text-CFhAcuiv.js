import{An as e,Ir as t,Mr as n,Or as r,Rr as i,S as a,Tn as o,Tr as s,Yr as c,_n as l,bn as u,hr as d,nn as f,p,pi as m,pr as h,tn as g,ur as _,zr as v}from"./index-OSJaNWuD.js";function y(e,t){return r(()=>{for(let n of t)if(e[n]!==void 0)return e[n];return e[t[t.length-1]]})}var b=/^(\d|\.)+$/,x=/(\d|\.)+/;function S(e,{c:t=1,offset:n=0,attachPx:r=!0}={}){if(typeof e==`number`){let r=(e+n)*t;return r===0?`0`:`${r}px`}if(typeof e==`string`){if(b.test(e)){let i=(Number(e)+n)*t;return r?i===0?`0`:`${i}px`:`${i}`}{let r=x.exec(e);return r?e.replace(x,String((Number(r[0])+n)*t)):e}}return e}function C(){let t=v(a,null);return t===null&&e(`use-message`,"No outer <n-message-provider /> founded. See prerequisite in https://www.naiveui.com/en-US/os-theme/components/message for more details. If you want to use `useMessage` outside setup, please check https://www.naiveui.com/zh-CN/os-theme/components/message#Q-&-A."),t}var w=_(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[h(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),h(`italic`,{fontStyle:`italic`}),h(`underline`,{textDecoration:`underline`}),h(`code`,`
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
 `)]),T={...g.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},E=t({name:`Text`,props:T,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=o(e),i=g(`Typography`,`-text`,w,p,e,t),a=r(()=>{let{depth:t,type:n}=e,r=n==="default"?t===void 0?`textColor`:`textColor${t}Depth`:d(`textColor`,n),{common:{fontWeightStrong:a,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:u,codeBorder:f,[r]:p}}=i.value;return{"--n-bezier":s,"--n-text-color":p,"--n-font-weight-strong":a,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":u,"--n-code-border":f}}),s=n?f(`text`,r(()=>`${e.type[0]}${e.depth||``}`),a,e):void 0;return{mergedClsPrefix:t,compitableTag:y(e,[`as`,`tag`]),cssVars:n?void 0:a,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:e}=this;this.onRender?.();let t=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],r=this.$slots.default?.();return this.code?(c(),n(`code`,{key:1,class:l(t),style:m(this.cssVars)},[this.delete?(c(),n(`del`,{key:0},[u(()=>r)])):(c(),n(s,{key:1},[u(()=>r)],64))],6)):this.delete?(c(),n(`del`,{key:2,class:l(t),style:m(this.cssVars)},[u(()=>r)],6)):i(this.compitableTag||`span`,{class:t,style:this.cssVars},r)}});export{y as i,C as n,S as r,E as t};