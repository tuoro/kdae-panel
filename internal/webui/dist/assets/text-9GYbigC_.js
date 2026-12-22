import{Br as e,Cn as t,Dr as n,Fr as r,Jr as i,Lr as a,Nt as o,Or as s,Qt as c,ci as l,cr as u,ct as d,dn as f,dr as p,dt as m,en as h,fi as g,ft as _,g as v,hn as y,jr as b,jt as x,kr as S,kt as C,lt as w,on as T,ot as E,pr as D,pt as O,rn as k,sn as A,sr as j,st as M,tn as N,ur as P,ut as F,vn as I,wr as L}from"./index-FdzrbFo7.js";function R(e,t){return n(()=>{for(let n of t)if(e[n]!==void 0)return e[n];return e[t[t.length-1]]})}var z={name:`Alert`,common:k,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,infoColor:m,successColor:h,warningColor:g,errorColor:v,fontSize:y}=e;return{..._,fontSize:y,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,borderInfo:`1px solid ${A(i,T(m,{alpha:.25}))}`,colorInfo:A(i,T(m,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:m,contentTextColorInfo:c,closeColorHoverInfo:l,closeColorPressedInfo:u,closeIconColorInfo:d,closeIconColorHoverInfo:f,closeIconColorPressedInfo:p,borderSuccess:`1px solid ${A(i,T(h,{alpha:.25}))}`,colorSuccess:A(i,T(h,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:h,contentTextColorSuccess:c,closeColorHoverSuccess:l,closeColorPressedSuccess:u,closeIconColorSuccess:d,closeIconColorHoverSuccess:f,closeIconColorPressedSuccess:p,borderWarning:`1px solid ${A(i,T(g,{alpha:.33}))}`,colorWarning:A(i,T(g,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:g,contentTextColorWarning:c,closeColorHoverWarning:l,closeColorPressedWarning:u,closeIconColorWarning:d,closeIconColorHoverWarning:f,closeIconColorPressedWarning:p,borderError:`1px solid ${A(i,T(v,{alpha:.25}))}`,colorError:A(i,T(v,{alpha:.08})),titleTextColorError:s,iconColorError:v,contentTextColorError:c,closeColorHoverError:l,closeColorPressedError:u,closeIconColorError:d,closeIconColorHoverError:f,closeIconColorPressedError:p}}},B=u(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[P(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),p(`closable`,[u(`alert-body`,[P(`title`,`
 padding-right: 24px;
 `)])]),P(`icon`,{color:`var(--n-icon-color)`}),u(`alert-body`,{padding:`var(--n-padding)`},[P(`title`,{color:`var(--n-title-text-color)`}),P(`content`,{color:`var(--n-content-text-color)`})]),E({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),P(`icon`,`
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
 `),P(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),p(`show-icon`,[u(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),p(`right-adjust`,[u(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),u(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[P(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[j(`& +`,[P(`content`,{marginTop:`9px`})])]),P(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),P(`icon`,{transition:`color .3s var(--n-bezier)`})]),V={...h.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},H=r({name:`Alert`,inheritAttrs:!1,props:V,slots:Object,setup(e){let{mergedClsPrefixRef:r,mergedBorderedRef:i,inlineThemeDisabled:a,mergedRtlRef:o}=t(e),s=h(`Alert`,`-alert`,B,z,e,r),c=C(`Alert`,o,r),u=n(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=s.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:o,iconSize:c,iconMargin:l,iconMarginRtl:u,closeIconSize:d,closeBorderRadius:p,closeSize:m,closeMargin:h,closeMarginRtl:g,padding:_}=n,{type:v}=e,{left:y,right:b}=f(l);return{"--n-bezier":t,"--n-color":n[D(`color`,v)],"--n-close-icon-size":d,"--n-close-border-radius":p,"--n-close-color-hover":n[D(`closeColorHover`,v)],"--n-close-color-pressed":n[D(`closeColorPressed`,v)],"--n-close-icon-color":n[D(`closeIconColor`,v)],"--n-close-icon-color-hover":n[D(`closeIconColorHover`,v)],"--n-close-icon-color-pressed":n[D(`closeIconColorPressed`,v)],"--n-icon-color":n[D(`iconColor`,v)],"--n-border":n[D(`border`,v)],"--n-title-text-color":n[D(`titleTextColor`,v)],"--n-content-text-color":n[D(`contentTextColor`,v)],"--n-line-height":o,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":c,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":m,"--n-close-margin":h,"--n-close-margin-rtl":g,"--n-padding":_,"--n-icon-margin-left":y,"--n-icon-margin-right":b}}),d=a?N(`alert`,n(()=>e.type[0]),u,e):void 0,p=l(!0),m=()=>{let{onAfterLeave:t,onAfterHide:n}=e;t&&t(),n&&n()};return{rtlEnabled:c,mergedClsPrefix:r,mergedBordered:i,visible:p,handleCloseClick:()=>{Promise.resolve(e.onClose?.()).then(e=>{e!==!1&&(p.value=!1)})},handleAfterLeave:()=>{m()},mergedTheme:s,cssVars:a?void 0:u,themeClass:d?.themeClass,onRender:d?.onRender}},render(){return this.onRender?.(),i(),S(M,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:t,$slots:n}=this,r={class:[`${t}-alert`,this.themeClass,this.closable&&`${t}-alert--closable`,this.showIcon&&`${t}-alert--show-icon`,!this.title&&this.closable&&`${t}-alert--right-adjust`,this.rtlEnabled&&`${t}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(i(),b(`div`,e({key:1},e(this.$attrs,r)),[I(()=>this.closable&&(i(),S(O,{clsPrefix:t,class:y(`${t}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),I(()=>this.bordered&&(i(),b(`div`,{class:y(`${t}-alert__border`)},null,2))),I(()=>this.showIcon&&(i(),b(`div`,{class:y(`${t}-alert__icon`),"aria-hidden":`true`},[I(()=>x(n.icon,()=>[(i(),S(c,{clsPrefix:t},{default:()=>{switch(this.type){case`success`:return i(),S(w,{key:3});case`info`:return i(),S(F,{key:4});case`warning`:return i(),S(d,{key:5});case`error`:return i(),S(m,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),s(`div`,{class:y([`${t}-alert-body`,this.mergedBordered&&`${t}-alert-body--bordered`])},[I(()=>o(n.header,e=>{let n=e||this.title;return n?(i(),b(`div`,{key:2,class:y(`${t}-alert-body__title`)},[I(()=>n)],2)):null})),I(()=>n.default&&(i(),b(`div`,{class:y(`${t}-alert-body__content`)},[I(()=>n.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}}),U=u(`text`,`
 transition: color .3s var(--n-bezier);
 color: var(--n-text-color);
`,[p(`strong`,`
 font-weight: var(--n-font-weight-strong);
 `),p(`italic`,{fontStyle:`italic`}),p(`underline`,{textDecoration:`underline`}),p(`code`,`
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
 `)]),W={...h.props,code:Boolean,type:{type:String,default:`default`},delete:Boolean,strong:Boolean,italic:Boolean,underline:Boolean,depth:[String,Number],tag:String,as:{type:String,validator:()=>!0,default:void 0}},G=r({name:`Text`,props:W,setup(e){let{mergedClsPrefixRef:r,inlineThemeDisabled:i}=t(e),a=h(`Typography`,`-text`,U,v,e,r),o=n(()=>{let{depth:t,type:n}=e,r=n==="default"?t===void 0?`textColor`:`textColor${t}Depth`:D(`textColor`,n),{common:{fontWeightStrong:i,fontFamilyMono:o,cubicBezierEaseInOut:s},self:{codeTextColor:c,codeBorderRadius:l,codeColor:u,codeBorder:d,[r]:f}}=a.value;return{"--n-bezier":s,"--n-text-color":f,"--n-font-weight-strong":i,"--n-font-famliy-mono":o,"--n-code-border-radius":l,"--n-code-text-color":c,"--n-code-color":u,"--n-code-border":d}}),s=i?N(`text`,n(()=>`${e.type[0]}${e.depth||``}`),o,e):void 0;return{mergedClsPrefix:r,compitableTag:R(e,[`as`,`tag`]),cssVars:i?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:e}=this;this.onRender?.();let t=[`${e}-text`,this.themeClass,{[`${e}-text--code`]:this.code,[`${e}-text--delete`]:this.delete,[`${e}-text--strong`]:this.strong,[`${e}-text--italic`]:this.italic,[`${e}-text--underline`]:this.underline}],n=this.$slots.default?.();return this.code?(i(),b(`code`,{key:1,class:y(t),style:g(this.cssVars)},[this.delete?(i(),b(`del`,{key:0},[I(()=>n)])):(i(),b(L,{key:1},[I(()=>n)],64))],6)):this.delete?(i(),b(`del`,{key:2,class:y(t),style:g(this.cssVars)},[I(()=>n)],6)):a(this.compitableTag||`span`,{class:t,style:this.cssVars},n)}});export{H as n,R as r,G as t};