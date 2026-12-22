import{$t as e,Ar as t,At as n,Hr as r,Lr as i,Mt as a,Nr as o,Pt as s,Xr as c,cn as l,cr as u,ct as d,di as f,dr as p,dt as m,fn as h,fr as g,ft as _,gn as v,in as y,jr as b,kr as x,lr as S,lt as C,mr as w,mt as T,nn as E,pt as D,sn as O,st as k,tn as A,ut as j,wn as M,yn as N}from"./index-Dlxb3G16.js";var P={name:`Alert`,common:y,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:u,closeColorPressed:d,closeIconColor:f,closeIconColorHover:p,closeIconColorPressed:m,infoColor:h,successColor:g,warningColor:_,errorColor:v,fontSize:y}=e;return{...D,fontSize:y,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:u,closeColorPressed:d,closeIconColor:f,closeIconColorHover:p,closeIconColorPressed:m,borderInfo:`1px solid ${l(i,O(h,{alpha:.25}))}`,colorInfo:l(i,O(h,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:h,contentTextColorInfo:c,closeColorHoverInfo:u,closeColorPressedInfo:d,closeIconColorInfo:f,closeIconColorHoverInfo:p,closeIconColorPressedInfo:m,borderSuccess:`1px solid ${l(i,O(g,{alpha:.25}))}`,colorSuccess:l(i,O(g,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:g,contentTextColorSuccess:c,closeColorHoverSuccess:u,closeColorPressedSuccess:d,closeIconColorSuccess:f,closeIconColorHoverSuccess:p,closeIconColorPressedSuccess:m,borderWarning:`1px solid ${l(i,O(_,{alpha:.33}))}`,colorWarning:l(i,O(_,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:_,contentTextColorWarning:c,closeColorHoverWarning:u,closeColorPressedWarning:d,closeIconColorWarning:f,closeIconColorHoverWarning:p,closeIconColorPressedWarning:m,borderError:`1px solid ${l(i,O(v,{alpha:.25}))}`,colorError:l(i,O(v,{alpha:.08})),titleTextColorError:s,iconColorError:v,contentTextColorError:c,closeColorHoverError:u,closeColorPressedError:d,closeIconColorError:f,closeIconColorHoverError:p,closeIconColorPressedError:m}}},F=S(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[p(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),g(`closable`,[S(`alert-body`,[p(`title`,`
 padding-right: 24px;
 `)])]),p(`icon`,{color:`var(--n-icon-color)`}),S(`alert-body`,{padding:`var(--n-padding)`},[p(`title`,{color:`var(--n-title-text-color)`}),p(`content`,{color:`var(--n-content-text-color)`})]),k({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),p(`icon`,`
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
 `),p(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),g(`show-icon`,[S(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),g(`right-adjust`,[S(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),S(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[p(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[u(`& +`,[p(`content`,{marginTop:`9px`})])]),p(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),p(`icon`,{transition:`color .3s var(--n-bezier)`})]),I={...A.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},L=i({name:`Alert`,inheritAttrs:!1,props:I,slots:Object,setup(e){let{mergedClsPrefixRef:t,mergedBorderedRef:r,inlineThemeDisabled:i,mergedRtlRef:a}=M(e),o=A(`Alert`,`-alert`,F,P,e,t),s=n(`Alert`,a,t),c=x(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=o.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:s,iconSize:c,iconMargin:l,iconMarginRtl:u,closeIconSize:d,closeBorderRadius:f,closeSize:p,closeMargin:m,closeMarginRtl:g,padding:_}=n,{type:v}=e,{left:y,right:b}=h(l);return{"--n-bezier":t,"--n-color":n[w(`color`,v)],"--n-close-icon-size":d,"--n-close-border-radius":f,"--n-close-color-hover":n[w(`closeColorHover`,v)],"--n-close-color-pressed":n[w(`closeColorPressed`,v)],"--n-close-icon-color":n[w(`closeIconColor`,v)],"--n-close-icon-color-hover":n[w(`closeIconColorHover`,v)],"--n-close-icon-color-pressed":n[w(`closeIconColorPressed`,v)],"--n-icon-color":n[w(`iconColor`,v)],"--n-border":n[w(`border`,v)],"--n-title-text-color":n[w(`titleTextColor`,v)],"--n-content-text-color":n[w(`contentTextColor`,v)],"--n-line-height":s,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":c,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":p,"--n-close-margin":m,"--n-close-margin-rtl":g,"--n-padding":_,"--n-icon-margin-left":y,"--n-icon-margin-right":b}}),l=i?E(`alert`,x(()=>e.type[0]),c,e):void 0,u=f(!0),d=()=>{let{onAfterLeave:t,onAfterHide:n}=e;t&&t(),n&&n()};return{rtlEnabled:s,mergedClsPrefix:t,mergedBordered:r,visible:u,handleCloseClick:()=>{Promise.resolve(e.onClose?.()).then(e=>{e!==!1&&(u.value=!1)})},handleAfterLeave:()=>{d()},mergedTheme:o,cssVars:i?void 0:c,themeClass:l?.themeClass,onRender:l?.onRender}},render(){return this.onRender?.(),c(),b(d,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:n,$slots:i}=this,l={class:[`${n}-alert`,this.themeClass,this.closable&&`${n}-alert--closable`,this.showIcon&&`${n}-alert--show-icon`,!this.title&&this.closable&&`${n}-alert--right-adjust`,this.rtlEnabled&&`${n}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(c(),o(`div`,r({key:1},r(this.$attrs,l)),[N(()=>this.closable&&(c(),b(T,{clsPrefix:n,class:v(`${n}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),N(()=>this.bordered&&(c(),o(`div`,{class:v(`${n}-alert__border`)},null,2))),N(()=>this.showIcon&&(c(),o(`div`,{class:v(`${n}-alert__icon`),"aria-hidden":`true`},[N(()=>a(i.icon,()=>[(c(),b(e,{clsPrefix:n},{default:()=>{switch(this.type){case`success`:return c(),b(j,{key:3});case`info`:return c(),b(m,{key:4});case`warning`:return c(),b(C,{key:5});case`error`:return c(),b(_,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),t(`div`,{class:v([`${n}-alert-body`,this.mergedBordered&&`${n}-alert-body--bordered`])},[N(()=>s(i.header,e=>{let t=e||this.title;return t?(c(),o(`div`,{key:2,class:v(`${n}-alert-body__title`)},[N(()=>t)],2)):null})),N(()=>i.default&&(c(),o(`div`,{class:v(`${n}-alert-body__content`)},[N(()=>i.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}});export{L as t};