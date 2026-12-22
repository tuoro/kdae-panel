import{Ar as e,Cn as t,Lr as n,Mr as r,Nt as i,Or as a,Qt as o,Ur as s,Zr as c,cr as l,ct as u,dn as d,dr as f,dt as p,en as m,ft as h,hn as g,jt as _,kr as v,kt as y,lt as b,on as x,ot as S,pi as C,pr as w,pt as T,rn as E,sn as D,sr as O,st as k,tn as A,ur as j,ut as M,vn as N}from"./index-DOFOXb2E.js";var P={name:`Alert`,common:E,self:function(e){let{lineHeight:t,borderRadius:n,fontWeightStrong:r,baseColor:i,dividerColor:a,actionColor:o,textColor1:s,textColor2:c,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,infoColor:m,successColor:g,warningColor:_,errorColor:v,fontSize:y}=e;return{...h,fontSize:y,lineHeight:t,titleFontWeight:r,borderRadius:n,border:`1px solid ${a}`,color:o,titleTextColor:s,iconColor:c,contentTextColor:c,closeBorderRadius:n,closeColorHover:l,closeColorPressed:u,closeIconColor:d,closeIconColorHover:f,closeIconColorPressed:p,borderInfo:`1px solid ${D(i,x(m,{alpha:.25}))}`,colorInfo:D(i,x(m,{alpha:.08})),titleTextColorInfo:s,iconColorInfo:m,contentTextColorInfo:c,closeColorHoverInfo:l,closeColorPressedInfo:u,closeIconColorInfo:d,closeIconColorHoverInfo:f,closeIconColorPressedInfo:p,borderSuccess:`1px solid ${D(i,x(g,{alpha:.25}))}`,colorSuccess:D(i,x(g,{alpha:.08})),titleTextColorSuccess:s,iconColorSuccess:g,contentTextColorSuccess:c,closeColorHoverSuccess:l,closeColorPressedSuccess:u,closeIconColorSuccess:d,closeIconColorHoverSuccess:f,closeIconColorPressedSuccess:p,borderWarning:`1px solid ${D(i,x(_,{alpha:.33}))}`,colorWarning:D(i,x(_,{alpha:.08})),titleTextColorWarning:s,iconColorWarning:_,contentTextColorWarning:c,closeColorHoverWarning:l,closeColorPressedWarning:u,closeIconColorWarning:d,closeIconColorHoverWarning:f,closeIconColorPressedWarning:p,borderError:`1px solid ${D(i,x(v,{alpha:.25}))}`,colorError:D(i,x(v,{alpha:.08})),titleTextColorError:s,iconColorError:v,contentTextColorError:c,closeColorHoverError:l,closeColorPressedError:u,closeIconColorError:d,closeIconColorHoverError:f,closeIconColorPressedError:p}}},F=l(`alert`,`
 line-height: var(--n-line-height);
 border-radius: var(--n-border-radius);
 position: relative;
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 text-align: start;
 word-break: break-word;
`,[j(`border`,`
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 transition: border-color .3s var(--n-bezier);
 border: var(--n-border);
 pointer-events: none;
 `),f(`closable`,[l(`alert-body`,[j(`title`,`
 padding-right: 24px;
 `)])]),j(`icon`,{color:`var(--n-icon-color)`}),l(`alert-body`,{padding:`var(--n-padding)`},[j(`title`,{color:`var(--n-title-text-color)`}),j(`content`,{color:`var(--n-content-text-color)`})]),S({originalTransition:`transform .3s var(--n-bezier)`,enterToProps:{transform:`scale(1)`},leaveToProps:{transform:`scale(0.9)`}}),j(`icon`,`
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
 `),j(`close`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 position: absolute;
 right: 0;
 top: 0;
 margin: var(--n-close-margin);
 `),f(`show-icon`,[l(`alert-body`,{paddingLeft:`calc(var(--n-icon-margin-left) + var(--n-icon-size) + var(--n-icon-margin-right))`})]),f(`right-adjust`,[l(`alert-body`,{paddingRight:`calc(var(--n-close-size) + var(--n-padding) + 2px)`})]),l(`alert-body`,`
 border-radius: var(--n-border-radius);
 transition: border-color .3s var(--n-bezier);
 `,[j(`title`,`
 transition: color .3s var(--n-bezier);
 font-size: 16px;
 line-height: 19px;
 font-weight: var(--n-title-font-weight);
 `,[O(`& +`,[j(`content`,{marginTop:`9px`})])]),j(`content`,{transition:`color .3s var(--n-bezier)`,fontSize:`var(--n-font-size)`})]),j(`icon`,{transition:`color .3s var(--n-bezier)`})]),I={...m.props,title:String,showIcon:{type:Boolean,default:!0},type:{type:String,default:`default`},bordered:{type:Boolean,default:!0},closable:Boolean,onClose:Function,onAfterLeave:Function,onAfterHide:Function},L=n({name:`Alert`,inheritAttrs:!1,props:I,slots:Object,setup(e){let{mergedClsPrefixRef:n,mergedBorderedRef:r,inlineThemeDisabled:i,mergedRtlRef:o}=t(e),s=m(`Alert`,`-alert`,F,P,e,n),c=y(`Alert`,o,n),l=a(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=s.value,{fontSize:r,borderRadius:i,titleFontWeight:a,lineHeight:o,iconSize:c,iconMargin:l,iconMarginRtl:u,closeIconSize:f,closeBorderRadius:p,closeSize:m,closeMargin:h,closeMarginRtl:g,padding:_}=n,{type:v}=e,{left:y,right:b}=d(l);return{"--n-bezier":t,"--n-color":n[w(`color`,v)],"--n-close-icon-size":f,"--n-close-border-radius":p,"--n-close-color-hover":n[w(`closeColorHover`,v)],"--n-close-color-pressed":n[w(`closeColorPressed`,v)],"--n-close-icon-color":n[w(`closeIconColor`,v)],"--n-close-icon-color-hover":n[w(`closeIconColorHover`,v)],"--n-close-icon-color-pressed":n[w(`closeIconColorPressed`,v)],"--n-icon-color":n[w(`iconColor`,v)],"--n-border":n[w(`border`,v)],"--n-title-text-color":n[w(`titleTextColor`,v)],"--n-content-text-color":n[w(`contentTextColor`,v)],"--n-line-height":o,"--n-border-radius":i,"--n-font-size":r,"--n-title-font-weight":a,"--n-icon-size":c,"--n-icon-margin":l,"--n-icon-margin-rtl":u,"--n-close-size":m,"--n-close-margin":h,"--n-close-margin-rtl":g,"--n-padding":_,"--n-icon-margin-left":y,"--n-icon-margin-right":b}}),u=i?A(`alert`,a(()=>e.type[0]),l,e):void 0,f=C(!0),p=()=>{let{onAfterLeave:t,onAfterHide:n}=e;t&&t(),n&&n()};return{rtlEnabled:c,mergedClsPrefix:n,mergedBordered:r,visible:f,handleCloseClick:()=>{Promise.resolve(e.onClose?.()).then(e=>{e!==!1&&(f.value=!1)})},handleAfterLeave:()=>{p()},mergedTheme:s,cssVars:i?void 0:l,themeClass:u?.themeClass,onRender:u?.onRender}},render(){return this.onRender?.(),c(),e(k,{onAfterLeave:this.handleAfterLeave},{default:()=>{let{mergedClsPrefix:t,$slots:n}=this,a={class:[`${t}-alert`,this.themeClass,this.closable&&`${t}-alert--closable`,this.showIcon&&`${t}-alert--show-icon`,!this.title&&this.closable&&`${t}-alert--right-adjust`,this.rtlEnabled&&`${t}-alert--rtl`],style:this.cssVars,role:`alert`};return this.visible?(c(),r(`div`,s({key:1},s(this.$attrs,a)),[N(()=>this.closable&&(c(),e(T,{clsPrefix:t,class:g(`${t}-alert__close`),onClick:this.handleCloseClick},null,8,[`clsPrefix`,`class`,`onClick`]))),N(()=>this.bordered&&(c(),r(`div`,{class:g(`${t}-alert__border`)},null,2))),N(()=>this.showIcon&&(c(),r(`div`,{class:g(`${t}-alert__icon`),"aria-hidden":`true`},[N(()=>_(n.icon,()=>[(c(),e(o,{clsPrefix:t},{default:()=>{switch(this.type){case`success`:return c(),e(b,{key:3});case`info`:return c(),e(M,{key:4});case`warning`:return c(),e(u,{key:5});case`error`:return c(),e(p,{key:6});default:return null}}},1032,[`clsPrefix`]))]))],2))),v(`div`,{class:g([`${t}-alert-body`,this.mergedBordered&&`${t}-alert-body--bordered`])},[N(()=>i(n.header,e=>{let n=e||this.title;return n?(c(),r(`div`,{key:2,class:g(`${t}-alert-body__title`)},[N(()=>n)],2)):null})),N(()=>n.default&&(c(),r(`div`,{class:g(`${t}-alert-body__content`)},[N(()=>n.default())],2)))],2)],16)):null}},1032,[`onAfterLeave`])}});export{L as t};