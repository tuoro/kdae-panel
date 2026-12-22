import{Ar as e,Dn as t,It as n,Mr as r,Mt as i,Pr as a,Pt as o,Rr as s,Sn as c,Ur as l,Zr as u,_r as d,ct as f,di as p,dn as m,dr as h,dt as g,fr as _,ft as v,hn as y,hr as b,ht as x,in as S,jr as C,lt as w,mr as T,mt as E,pt as D,rn as O,sn as k,tn as A,un as j,ut as M,yn as N}from"./index-6tnULBUj.js";var P={name:`Alert`,common:k,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,infoColor:h,successColor:g,warningColor:_,errorColor:v,fontSize:y}=e;return{...E,fontSize:y,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,borderInfo:`1px solid ${m(i,j(h,{alpha:.25}))}`,colorInfo:m(i,j(h,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:h,contentTextColorInfo:c,closeColorHoverInfo:l,closeColorPressedInfo:u,closeIconColorInfo:d,closeIconColorHoverInfo:f,closeIconColorPressedInfo:p,borderSuccess:`1px solid ${m(i,j(g,{alpha:.25}))}`,colorSuccess:m(i,j(g,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:g,contentTextColorSuccess:c,closeColorHoverSuccess:l,closeColorPressedSuccess:u,closeIconColorSuccess:d,closeIconColorHoverSuccess:f,closeIconColorPressedSuccess:p,borderWarning:`1px solid ${m(i,j(_,{alpha:.33}))}`,colorWarning:m(i,j(_,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:_,contentTextColorWarning:c,closeColorHoverWarning:l,closeColorPressedWarning:u,closeIconColorWarning:d,closeIconColorHoverWarning:f,closeIconColorPressedWarning:p,borderError:`1px solid ${m(i,j(v,{alpha:.25}))}`,colorError:m(i,j(v,{alpha:.08})),titleTextColorError:s,iconColorError:v,contentTextColorError:c,closeColorHoverError:l,closeColorPressedError:u,closeIconColorError:d,closeIconColorHoverError:f,closeIconColorPressedError:p}}},F=_(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[T(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),b(`closable`,[_(`alert-body`,[T(`title`,`
 padding-right: 24px;
 `)])]),T(`icon`,{color:`var(--n-icon-color)`}),_(`alert-body`,{padding:`var(--n-padding)`},[T(`title`,{color:`var(--n-title-text-color)`}),T(`content`,{color:`var(--n-content-text-color)`})]),f({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),T(`icon`,`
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
 `),T(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),b(`show-icon`,[_(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),b(`right-adjust`,[_(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),_(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[T(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[h(`& +`,[T(`content`,{marginTop:`9px`})])]),T(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),T(`icon`,{transition:`color .3s var(--n-bezier)`})]),I={...O.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},L=s({name:`Alert`,inheritAttrs:!1,props:I,slots:Object,setup(n){let{mergedClsPrefixRef:r,mergedBorderedRef:a,inlineThemeDisabled:o,mergedRtlRef:s}=t(n),c=O(`Alert`,`-alert`,F,P,n,r),l=i(`Alert`,s,r),u=e(()=>{let{common:{cubicBezierEaseInOut:e},self:t}=c.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:o,iconSize:s,iconMargin:l,iconMarginRtl:u,closeIconSize:f,closeBorderRadius:p,closeSize:m,closeMargin:h,closeMarginRtl:g,padding:_}=t,{type:v}=n,{left:b,right:x}=y(l);return{"--n-bezier":e,"--n-color":t[d(`color`,v)],"--n-close-icon-size":f,"--n-close-border-radius":p,"--n-close-color-hover":t[d(`closeColorHover`,v)],"--n-close-color-pressed":t[d(`closeColorPressed`,v)],"--n-close-icon-color":t[d(`closeIconColor`,v)],"--n-close-icon-color-hover":t[d(`closeIconColorHover`,v)],"--n-close-icon-color-pressed":t[d(`closeIconColorPressed`,v)],"--n-icon-color":t[d(`iconColor`,v)],"--n-border":t[d(`border`,v)],"--n-title-text-color":t[d(`titleTextColor`,v)],"--n-content-text-color":t[d(`contentTextColor`,v)],"--n-line-height":o,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":s,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":m,"--n-close-margin":h,"--n-close-margin-rtl":g,"--n-padding":_,"--n-icon-margin-left":b,"--n-icon-margin-right":x}}),f=o?S(`alert`,e(()=>n.type[0]),u,n):void 0,m=p(!0),h=()=>{let{onAfterLeave:e,onAfterHide:t}=n;e&&e(),t&&t()};return{rtlEnabled:l,mergedClsPrefix:r,mergedBordered:a,visible:m,handleCloseClick:()=>{Promise.resolve(n.onClose?.()).then(e=>{e!==!1&&(m.value=!1)})},handleAfterLeave:()=>{h()},mergedTheme:c,cssVars:o?void 0:u,themeClass:f?.themeClass,onRender:f?.onRender}},render(){return this.onRender?.(),u(),r(w,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:e,$slots:t}=this,i={class:[`${e}-alert`,this.themeClass,this.closable&&`${e}-alert--closable`,this.showIcon&&`${e}-alert--show-icon`,!this.title&&this.closable&&`${e}-alert--right-adjust`,this.rtlEnabled&&`${e}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(u(),a(`div`,l({key:1},l(this.$attrs,i)),[c(()=>this.closable&&(u(),r(x,{clsPrefix:e,class:N(`${e}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),c(()=>this.bordered&&(u(),a(`div`,{class:N(`${e}-alert__border`)},null,2))),c(()=>this.showIcon&&(u(),a(`div`,{class:N(`${e}-alert__icon`),"aria-hidden":`true`},[c(()=>o(t.icon,()=>[(u(),r(A,{clsPrefix:e},{default:()=>{switch(this.type){case`success`:return u(),r(g,{key:3});case`info`:return u(),r(v,{key:4});case`warning`:return u(),r(M,{key:5});case`error`:return u(),r(D,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),C(`div`,{class:N([`${e}-alert-body`,this.mergedBordered&&`${e}-alert-body--bordered`])},[c(()=>n(t.header,t=>{let n=t||this.title;return n?(u(),a(`div`,{key:2,class:N(`${e}-alert-body__title`)},[c(()=>n)],2)):null})),c(()=>t.default&&(u(),a(`div`,{class:N(`${e}-alert-body__content`)},[c(()=>t.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}});export{L as t};