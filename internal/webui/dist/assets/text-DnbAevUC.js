import{Ar as e,Cn as t,Ir as n,Mr as r,Nt as i,Or as a,Qt as o,Rr as s,Tr as c,Vr as l,Yr as u,cr as d,ct as f,dn as p,dr as m,dt as h,en as g,ft as _,g as v,hn as y,jt as b,kr as x,kt as S,li as C,lt as w,on as T,ot as E,pi as D,pr as O,pt as k,rn as A,sn as j,sr as M,st as N,tn as P,ur as F,ut as I,vn as L}from"./index-CXMQ2a5G.js";function R(e,t){return a(()=>{for(let n of t)if(e[n]!==void 0)return e[n];return e[t[t.length-1]]})}var z={name:`Alert`,common:A,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,infoColor:m,successColor:h,warningColor:g,errorColor:v,fontSize:y}=e;return{..._,fontSize:y,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,borderInfo:`1px solid ${j(i,T(m,{alpha:.25}))}`,colorInfo:j(i,T(m,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:m,contentTextColorInfo:c,closeColorHoverInfo:l,closeColorPressedInfo:u,closeIconColorInfo:d,closeIconColorHoverInfo:f,closeIconColorPressedInfo:p,borderSuccess:`1px solid ${j(i,T(h,{alpha:.25}))}`,colorSuccess:j(i,T(h,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:h,contentTextColorSuccess:c,closeColorHoverSuccess:l,closeColorPressedSuccess:u,closeIconColorSuccess:d,closeIconColorHoverSuccess:f,closeIconColorPressedSuccess:p,borderWarning:`1px solid ${j(i,T(g,{alpha:.33}))}`,colorWarning:j(i,T(g,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:g,contentTextColorWarning:c,closeColorHoverWarning:l,closeColorPressedWarning:u,closeIconColorWarning:d,closeIconColorHoverWarning:f,closeIconColorPressedWarning:p,borderError:`1px solid ${j(i,T(v,{alpha:.25}))}`,colorError:j(i,T(v,{alpha:.08})),titleTextColorError:s,iconColorError:v,contentTextColorError:c,closeColorHoverError:l,closeColorPressedError:u,closeIconColorError:d,closeIconColorHoverError:f,closeIconColorPressedError:p}}},B=d(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[F(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),m(`closable`,[d(`alert-body`,[F(`title`,`
 padding-right: 24px;
 `)])]),F(`icon`,{color:`var(--n-icon-color)`}),d(`alert-body`,{padding:`var(--n-padding)`},[F(`title`,{color:`var(--n-title-text-color)`}),F(`content`,{color:`var(--n-content-text-color)`})]),E({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),F(`icon`,`
 position: absolute;
 left: 0;
 top: 0;
 align-items: center;
 justify-content: center;
 display: flex;
 width: var(--n-icon-size);
 height: var(--n-icon-size);
 font-size: var(--n-icon-size);
 margin: var(--n-icon-margin);
 `),F(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),m(`show-icon`,[d(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),m(`right-adjust`,[d(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),d(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[F(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[M(`& +`,[F(`content`,{marginTop:`9px`})])]),F(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),F(`icon`,{transition:`color .3s var(--n-bezier)`})]),V={...g.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},H=n({name:`Alert`,inheritAttrs:!1,props:V,slots:Object,setup(e){let{mergedClsPrefixRef:n,mergedBorderedRef:r,inlineThemeDisabled:i,mergedRtlRef:o}=t(e),s=g(`Alert`,`-alert`,B,z,e,n),c=S(`Alert`,o,n),l=a(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=s.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:o,iconSize:c,iconMargin:l,iconMarginRtl:u,closeIconSize:d,closeBorderRadius:f,closeSize:m,closeMargin:h,closeMarginRtl:g,padding:_}=n,{type:v}=e,{left:y,right:b}=p(l);return{"--n-bezier":t,"--n-color":n[O(`color`,v)],"--n-close-icon-size":d,"--n-close-border-radius":f,"--n-close-color-hover":n[O(`closeColorHover`,v)],"--n-close-color-pressed":n[O(`closeColorPressed`,v)],"--n-close-icon-color":n[O(`closeIconColor`,v)],"--n-close-icon-color-hover":n[O(`closeIconColorHover`,v)],"--n-close-icon-color-pressed":n[O(`closeIconColorPressed`,v)],"--n-icon-color":n[O(`iconColor`,v)],"--n-border":n[O(`border`,v)],"--n-title-text-color":n[O(`titleTextColor`,v)],"--n-content-text-color":n[O(`contentTextColor`,v)],"--n-line-height":o,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":c,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":m,"--n-close-margin":h,"--n-close-margin-rtl":g,"--n-padding":_,"--n-icon-margin-left":y,"--n-icon-margin-right":b}}),u=i?P(`alert`,a(()=>e.type[0]),l,e):void 0,d=C(!0),f=()=>{let{onAfterLeave:t,onAfterHide:n}=e;t&&t(),n&&n()};return{rtlEnabled:c,mergedClsPrefix:n,mergedBordered:r,visible:d,handleCloseClick:()=>{Promise.resolve(e.onClose?.()).then(e=>{e!==!1&&(d.value=!1)})},handleAfterLeave:()=>{f()},mergedTheme:s,cssVars:i?void 0:l,themeClass:u?.themeClass,onRender:u?.onRender}},render(){return this.onRender?.(),u(),e(N,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:t,$slots:n}=this,a={class:[`${t}-alert`,this.themeClass,this.closable&&`${t}-alert--closable`,this.showIcon&&`${t}-alert--show-icon`,!this.title&&this.closable&&`${t}-alert--right-adjust`,this.rtlEnabled&&`${t}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(u(),r(`div`,l({key:1},l(this.$attrs,a)),[L(()=>this.closable&&(u(),e(k,{clsPrefix:t,class:y(`${t}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),L(()=>this.bordered&&(u(),r(`div`,{class:y(`${t}-alert__border`)},null,2))),L(()=>this.showIcon&&(u(),r(`div`,{class:y(`${t}-alert__icon`),"aria-hidden":`true`},[L(()=>b(n.icon,()=>[(u(),e(o,{clsPrefix:t},{default:()=>{switch(this.type){case`success`:return u(),e(w,{key:3});case`info`:return u(),e(I,{key:4});case`warning`:return u(),e(f,{key:5});case`error`:return u(),e(h,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),x(`div`,{class:y([`${t}-alert-body`,this.mergedBordered&&`${t}-alert-body--bordered`])},[L(()=>i(n.header,e=>{let n=e||this.title;return n?(u(),r(`div`,{key:2,class:y(`${t}-alert-body__title`)},[L(()=>n)],2)):null})),L(()=>n.default&&(u(),r(`div`,{class:y(`${t}-alert-body__content`)},[L(()=>n.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}}),U=d(`text`,`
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
 `)]),W={...g.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},G=n({name:`Text`,props:W,setup(e){let{mergedClsPrefixRef:n,inlineThemeDisabled:r}=t(e),i=g(`Typography`,`-text`,U,v,e,n),o=a(()=>{let{depth:t,type:n}=e,r=n==="default"?t===void 0?`textColor`:`textColor${t}Depth`:O(`textColor`,n),{common:{fontWeightStrong:a,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:u,codeBorder:d,[r]:f}}=i.value;return{"--n-bezier":s,"--n-text-color":f,"--n-font-weight-strong":a,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":u,"--n-code-border":d}}),s=r?P(`text`,a(()=>`${e.type[0]}${e.depth||``}`),o,e):void 0;return{mergedClsPrefix:n,compitableTag:R(e,[`as`,`tag`]),cssVars:r?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:e}=this;this.onRender?.();let t=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],n=this.$slots.default?.();return this.code?(u(),r(`code`,{key:1,class:y(t),style:D(this.cssVars)},[this.delete?(u(),r(`del`,{key:0},[L(()=>n)])):(u(),r(c,{key:1},[L(()=>n)],64))],6)):this.delete?(u(),r(`del`,{key:2,class:y(t),style:D(this.cssVars)},[L(()=>n)],6)):s(this.compitableTag||`span`,{class:t,style:this.cssVars},n)}});export{H as n,R as r,G as t};