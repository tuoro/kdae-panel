import{$t as e,Ar as t,At as n,Ir as r,Mr as i,Mt as a,Or as o,Pt as s,Tn as c,Vr as l,Yr as u,_n as d,an as f,bn as p,cn as m,ct as h,dt as g,fr as _,ft as v,hr as y,kr as b,li as x,ln as S,lr as C,lt as w,nn as T,ot as E,pn as D,pr as O,pt as k,st as A,tn as j,ur as M,ut as N}from"./index-Cxz0VP9P.js";var P={name:`Alert`,common:f,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,infoColor:h,successColor:g,warningColor:_,errorColor:y,fontSize:b}=e;return{...v,fontSize:b,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,borderInfo:`1px solid ${S(i,m(h,{alpha:.25}))}`,colorInfo:S(i,m(h,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:h,contentTextColorInfo:c,closeColorHoverInfo:l,closeColorPressedInfo:u,closeIconColorInfo:d,closeIconColorHoverInfo:f,closeIconColorPressedInfo:p,borderSuccess:`1px solid ${S(i,m(g,{alpha:.25}))}`,colorSuccess:S(i,m(g,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:g,contentTextColorSuccess:c,closeColorHoverSuccess:l,closeColorPressedSuccess:u,closeIconColorSuccess:d,closeIconColorHoverSuccess:f,closeIconColorPressedSuccess:p,borderWarning:`1px solid ${S(i,m(_,{alpha:.33}))}`,colorWarning:S(i,m(_,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:_,contentTextColorWarning:c,closeColorHoverWarning:l,closeColorPressedWarning:u,closeIconColorWarning:d,closeIconColorHoverWarning:f,closeIconColorPressedWarning:p,borderError:`1px solid ${S(i,m(y,{alpha:.25}))}`,colorError:S(i,m(y,{alpha:.08})),titleTextColorError:s,iconColorError:y,contentTextColorError:c,closeColorHoverError:l,closeColorPressedError:u,closeIconColorError:d,closeIconColorHoverError:f,closeIconColorPressedError:p}}},F=M(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[_(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),O(`closable`,[M(`alert-body`,[_(`title`,`
 padding-right: 24px;
 `)])]),_(`icon`,{color:`var(--n-icon-color)`}),M(`alert-body`,{padding:`var(--n-padding)`},[_(`title`,{color:`var(--n-title-text-color)`}),_(`content`,{color:`var(--n-content-text-color)`})]),E({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),_(`icon`,`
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
 `),_(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),O(`show-icon`,[M(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),O(`right-adjust`,[M(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),M(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[_(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[C(`& +`,[_(`content`,{marginTop:`9px`})])]),_(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),_(`icon`,{transition:`color .3s var(--n-bezier)`})]),I={...j.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},L=r({name:`Alert`,inheritAttrs:!1,props:I,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:r,inlineThemeDisabled:i,mergedRtlRef:a}=c(e),s=j(`Alert`,`-alert`,F,P,e,t),l=n(`Alert`,a,t),u=o(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=s.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:o,iconSize:c,iconMargin:l,iconMarginRtl:u,closeIconSize:d,closeBorderRadius:f,closeSize:p,closeMargin:m,closeMarginRtl:h,padding:g}=n,{type:_}=e,{left:v,right:b}=D(l);return{"--n-bezier":t,"--n-color":n[y(`color`,_)],"--n-close-icon-size":d,"--n-close-border-radius":f,"--n-close-color-hover":n[y(`closeColorHover`,_)],"--n-close-color-pressed":n[y(`closeColorPressed`,_)],"--n-close-icon-color":n[y(`closeIconColor`,_)],"--n-close-icon-color-hover":n[y(`closeIconColorHover`,_)],"--n-close-icon-color-pressed":n[y(`closeIconColorPressed`,_)],"--n-icon-color":n[y(`iconColor`,_)],"--n-border":n[y(`border`,_)],"--n-title-text-color":n[y(`titleTextColor`,_)],"--n-content-text-color":n[y(`contentTextColor`,_)],"--n-line-height":o,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":c,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":p,"--n-close-margin":m,"--n-close-margin-rtl":h,"--n-padding":g,"--n-icon-margin-left":v,"--n-icon-margin-right":b}}),d=i?T(`alert`,o(()=>e.type[0]),u,e):void 0,f=x(!0),p=()=>{let{onAfterLeave:t,onAfterHide:n}=e;t&&t(),n&&n()};return{rtlEnabled:l,mergedClsPrefix:t,mergedBordered:r,visible:f,handleCloseClick:()=>{Promise.resolve(e.onClose?.()).then(e=>{e!==!1&&(f.value=!1)})},handleAfterLeave:()=>{p()},mergedTheme:s,cssVars:i?void 0:u,themeClass:d?.themeClass,onRender:d?.onRender}},render(){return this.onRender?.(),u(),t(A,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:n,$slots:r}=this,o={class:[`${n}-alert`,this.themeClass,this.closable&&`${n}-alert--closable`,this.showIcon&&`${n}-alert--show-icon`,!this.title&&this.closable&&`${n}-alert--right-adjust`,this.rtlEnabled&&`${n}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(u(),i(`div`,l({key:1},l(this.$attrs,o)),[p(()=>this.closable&&(u(),t(k,{clsPrefix:n,class:d(`${n}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),p(()=>this.bordered&&(u(),i(`div`,{class:d(`${n}-alert__border`)},null,2))),p(()=>this.showIcon&&(u(),i(`div`,{class:d(`${n}-alert__icon`),"aria-hidden":`true`},[p(()=>a(r.icon,()=>[(u(),t(e,{clsPrefix:n},{default:()=>{switch(this.type){case`success`:return u(),t(w,{key:3});case`info`:return u(),t(N,{key:4});case`warning`:return u(),t(h,{key:5});case`error`:return u(),t(g,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),b(`div`,{class:d([`${n}-alert-body`,this.mergedBordered&&`${n}-alert-body--bordered`])},[p(()=>s(r.header,e=>{let t=e||this.title;return t?(u(),i(`div`,{key:2,class:d(`${n}-alert-body__title`)},[p(()=>t)],2)):null})),p(()=>r.default&&(u(),i(`div`,{class:d(`${n}-alert-body__content`)},[p(()=>r.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}});export{L as t};