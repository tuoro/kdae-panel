import{$ as e,$r as t,$t as n,Ar as r,Fr as i,Gr as a,Ir as o,It as s,Mr as c,Mt as l,On as u,Or as d,Pr as f,Pt as p,Rr as m,Tn as h,Tr as g,U as _,Ut as v,Vr as y,X as b,Xr as x,Yr as S,Zr as ee,_n as C,_r as w,_t as T,a as E,ai as D,an as te,bn as O,bt as k,d as A,di as j,ei as ne,en as M,fi as N,fr as P,gn as F,gr as I,hr as re,ht as ie,ii as L,in as ae,jr as R,kn as oe,kr as z,kt as se,l as ce,li as B,ln as le,lr as V,mi as H,mr as U,nn as W,on as ue,ot as de,pi as G,pr as K,q as et,qr as tt,ri as nt,st as rt,t as it,tn as q,u as at,ui as ot,ur as J,v as st,yn as ct,zr as Y,zt as X}from"./index-D2f9hzQb.js";import{t as lt}from"./Alert-CxZXzhS1.js";import{n as ut}from"./Tag-DTNz8zjS.js";import{n as dt,t as en}from"./DrawerContent-D0vi55my.js";import{t as Z}from"./Icon-U_-_0epo.js";import{i as tn,n as nn,r as rn,t as an}from"./text-QY1mH24n.js";import{a as on,n as sn,r as cn,t as ln}from"./useMobileViewport-BJGqjHV_.js";import{t as un}from"./use-merged-state-c2TUz17c.js";import{o as dn,t as er}from"./create-BxmK8fMn.js";import{t as tr}from"./SwapHorizontalOutline-C5A2fecp.js";import{t as nr}from"./PanelUpdateAction-C-bLRdQU.js";var rr=e&&`loading`in document.createElement(`img`);function ir(e={}){let{root:t=null}=e;return{hash:`${e.rootMargin||`0px 0px 0px 0px`}-${Array.isArray(e.threshold)?e.threshold.join(`,`):e.threshold??`0`}`,options:{...e,root:(typeof t==`string`?document.querySelector(t):t)||document.documentElement}}}var ar=new WeakMap,or=new WeakMap,sr=new WeakMap,cr=(e,t,n)=>{if(!e)return()=>{};let r=ir(t),{root:i}=r.options,a,o=ar.get(i);o?a=o:(a=new Map,ar.set(i,a));let s,c;a.has(r.hash)?(c=a.get(r.hash))[1].has(e)||(s=c[0],c[1].add(e),s.observe(e)):((s=new IntersectionObserver(e=>{e.forEach(e=>{if(e.isIntersecting){let t=or.get(e.target),n=sr.get(e.target);t&&t(),n&&(n.value=!0)}})},r.options)).observe(e),c=[s,new Set([e])],a.set(r.hash,c));let l=!1,u=()=>{l||(or.delete(e),sr.delete(e),l=!0,c[1].has(e)&&(c[0].unobserve(e),c[1].delete(e)),c[1].size<=0&&a.delete(r.hash),a.size||ar.delete(i))};return or.set(e,u),sr.set(e,n),u},lr=u(`n-avatar-group`),ur=J(`avatar`,`
 width: var(--n-merged-size);
 height: var(--n-merged-size);
 color: #FFF;
 font-size: var(--n-font-size);
 display: inline-flex;
 position: relative;
 overflow: hidden;
 text-align: center;
 border: var(--n-border);
 border-radius: var(--n-border-radius);
 --n-merged-color: var(--n-color);
 background-color: var(--n-merged-color);
 transition:
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
`,[I(V(`&`,`--n-merged-color: var(--n-color-modal);`)),w(V(`&`,`--n-merged-color: var(--n-color-popover);`)),V(`img`,`
 width: 100%;
 height: 100%;
 `),P(`text`,`
 white-space: nowrap;
 display: inline-block;
 position: absolute;
 left: 50%;
 top: 50%;
 `),J(`icon`,`
 vertical-align: bottom;
 font-size: calc(var(--n-merged-size) - 6px);
 `),P(`text`,`line-height: 1.25`)]),dr=[`src`],ei={...q.props,size:[String,Number],src:String,circle:{type:Boolean,default:void 0},objectFit:String,round:{type:Boolean,default:void 0},bordered:{type:Boolean,default:void 0},onError:Function,fallbackSrc:String,intersectionObserverOptions:Object,lazy:Boolean,onLoad:Function,renderPlaceholder:Function,renderFallback:Function,imgProps:Object,color:String},ti=o({name:`Avatar`,props:ei,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=h(e),r=B(!1),i=null,o=B(null),s=B(null),c=()=>{let{value:e}=o;if(e&&(i===null||i!==e.innerHTML)){i=e.innerHTML;let{value:t}=s;if(t){let{offsetWidth:n,offsetHeight:r}=t,{offsetWidth:i,offsetHeight:a}=e,o=.9,s=Math.min(n/i*o,r/a*o,1);e.style.transform=`translateX(-50%) translateY(-50%) scale(${s})`}}},l=Y(lr,null),u=d(()=>{let{size:t}=e;if(t)return t;let{size:n}=l||{};return n||`medium`}),f=q(`Avatar`,`-avatar`,ur,et,e,t),p=Y(ut,null),m=d(()=>{if(l)return!0;let{round:t,circle:n}=e;return t!==void 0||n!==void 0?t||n:p?p.roundRef.value:!1}),g=d(()=>l?!0:e.bordered||!1),_=d(()=>{let t=u.value,n=m.value,r=g.value,{color:i}=e,{self:{borderRadius:a,fontSize:o,color:s,border:c,colorModal:l,colorPopover:d},common:{cubicBezierEaseInOut:p}}=f.value,h;return h=typeof t==`number`?`${t}px`:f.value.self[re(`height`,t)],{"--n-font-size":o,"--n-border":r?c:`none`,"--n-border-radius":n?`50%`:a,"--n-color":i||s,"--n-color-modal":i||l,"--n-color-popover":i||d,"--n-bezier":p,"--n-merged-size":`var(--n-avatar-size-override, ${h})`}}),v=n?W(`avatar`,d(()=>{let t=u.value,n=m.value,r=g.value,{color:i}=e,a=``;return t&&(a+=typeof t==`number`?`a${t}`:t[0]),n&&(a+=`b`),r&&(a+=`c`),i&&(a+=ie(i)),a}),_,e):void 0,y=B(!e.lazy);tt(()=>{if(e.lazy&&e.intersectionObserverOptions){let t,n=L(()=>{t?.(),t=void 0,e.lazy&&(t=cr(s.value,e.intersectionObserverOptions,y))});a(()=>{n(),t?.()})}}),nt(()=>e.src||e.imgProps?.src,()=>{r.value=!1});let b=B(!e.lazy);return{textRef:o,selfRef:s,mergedRoundRef:m,mergedClsPrefix:t,fitTextTransform:c,cssVars:n?void 0:_,themeClass:v?.themeClass,onRender:v?.onRender,hasLoadError:r,shouldStartLoading:y,loaded:b,mergedOnError:t=>{if(!y.value)return;r.value=!0;let{onError:n,imgProps:{onError:i}={}}=e;n?.(t),i?.(t)},mergedOnLoad:t=>{let{onLoad:n,imgProps:{onLoad:r}={}}=e;n?.(t),r?.(t),b.value=!0}}},render(){let{$slots:e,src:t,mergedClsPrefix:n,lazy:i,onRender:a,loaded:o,hasLoadError:s,imgProps:u={}}=this;a?.();let d,f=!o&&!s&&(this.renderPlaceholder?this.renderPlaceholder():this.$slots.placeholder?.());return d=this.hasLoadError?this.renderFallback?this.renderFallback():l(e.fallback,()=>[(S(),c(`img`,{src:this.fallbackSrc,style:G({objectFit:this.objectFit})},null,12,dr))]):p(e.default,e=>{if(e)return S(),r(k,{key:1,onResize:this.fitTextTransform},{default:()=>(S(),c(`span`,{ref:`textRef`,class:C(`${n}-avatar__text`)},[O(()=>e)],2))},1032,[`onResize`]);if(t||u.src){let e=this.src||u.src;return m(`img`,{...u,loading:rr&&!this.intersectionObserverOptions&&i?`lazy`:`eager`,src:i&&this.intersectionObserverOptions?this.shouldStartLoading?e:void 0:e,"data-image-src":e,onLoad:this.mergedOnLoad,onError:this.mergedOnError,style:[u.style||``,{objectFit:this.objectFit},f?{height:`0`,width:`0`,visibility:`hidden`,position:`absolute`}:``]})}}),S(),c(`span`,{ref:`selfRef`,class:C([`${n}-avatar`,this.themeClass]),style:G(this.cssVars)},[O(()=>d),O(()=>i&&f)],6)}}),ni=M({name:`Layout`,common:te,peers:{Scrollbar:ae},self:function(e){let{baseColor:t,textColor2:n,bodyColor:r,cardColor:i,dividerColor:a,actionColor:o,scrollbarColor:s,scrollbarColorHover:c,invertedColor:l}=e;return{textColor:n,textColorInverted:`#FFF`,color:r,colorEmbedded:o,headerColor:i,headerColorInverted:l,footerColor:o,footerColorInverted:l,headerBorderColor:a,headerBorderColorInverted:l,footerBorderColor:a,footerBorderColorInverted:l,siderBorderColor:a,siderBorderColorInverted:l,siderColor:i,siderColorInverted:l,siderToggleButtonBorder:`1px solid ${a}`,siderToggleButtonColor:t,siderToggleButtonIconColor:n,siderToggleButtonIconColorInverted:n,siderToggleBarColor:le(r,s),siderToggleBarColorHover:le(r,c),__invertScrollbar:`true`}}}),ri=u(`n-layout-sider`),ii={type:String,default:`static`},ai=J(`layout`,`
 color: var(--n-text-color);
 background-color: var(--n-color);
 box-sizing: border-box;
 position: relative;
 z-index: auto;
 flex: auto;
 overflow: hidden;
 transition:
 box-shadow .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
`,[J(`layout-scroll-container`,`
 overflow-x: hidden;
 box-sizing: border-box;
 height: 100%;
 `),K(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),oi={embedded:Boolean,position:ii,nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,onScroll:Function,contentClass:String,contentStyle:{type:[String,Object],default:``},hasSider:Boolean,siderPlacement:{type:String,default:`left`}},si=u(`n-layout`);function ci(e){return o({name:e?`LayoutContent`:`Layout`,props:{...q.props,...oi},setup(e){let t=B(null),n=B(null),{mergedClsPrefixRef:r,inlineThemeDisabled:i}=h(e),a=q(`Layout`,`-layout`,ai,ni,e,r);x(si,e);let o=0,s=0,c=t=>{let n=t.target;o=n.scrollLeft,s=n.scrollTop,e.onScroll?.(t)};se(()=>{if(e.nativeScrollbar){let e=t.value;e&&(e.scrollTop=s,e.scrollLeft=o)}});let l={display:`flex`,flexWrap:`nowrap`,width:`100%`,flexDirection:`row`},u={scrollTo:function(r,i){if(e.nativeScrollbar){let{value:e}=t;e&&(i===void 0?e.scrollTo(r):e.scrollTo(r,i))}else{let{value:e}=n;e&&e.scrollTo(r,i)}}},f=d(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=a.value;return{"--n-bezier":t,"--n-color":e.embedded?n.colorEmbedded:n.color,"--n-text-color":n.textColor}}),p=i?W(`layout`,d(()=>e.embedded?`e`:``),f,e):void 0;return{mergedClsPrefix:r,scrollableElRef:t,scrollbarInstRef:n,hasSiderStyle:l,mergedTheme:a,handleNativeElScroll:c,cssVars:i?void 0:f,themeClass:p?.themeClass,onRender:p?.onRender,...u}},render(){let{mergedClsPrefix:t,hasSider:n}=this;this.onRender?.();let i=n?this.hasSiderStyle:void 0,a=[this.themeClass,e&&`${t}-layout-content`,`${t}-layout`,`${t}-layout--${this.position}-positioned`];return S(),c(`div`,{class:C(a),style:G(this.cssVars)},[this.nativeScrollbar?(S(),c(`div`,{key:0,ref:`scrollableElRef`,class:C([`${t}-layout-scroll-container`,this.contentClass]),style:G([this.contentStyle,i]),onScroll:this.handleNativeElScroll},[O(()=>this.$slots.default?.())],46,[`onScroll`])):(S(),r(T,y({key:1},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,contentClass:this.contentClass,contentStyle:[this.contentStyle,i]}),ct(this.$slots),1040,[`onScroll`,`theme`,`themeOverrides`,`contentClass`,`contentStyle`]))],6)}})}var li=ci(!1),ui=ci(!0),di=J(`layout-header`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 box-sizing: border-box;
 width: 100%;
 background-color: var(--n-color);
 color: var(--n-text-color);
`,[K(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 `),K(`bordered`,`
 border-bottom: solid 1px var(--n-border-color);
 `)]),ea={position:ii,inverted:Boolean,bordered:Boolean},ta=o({name:`LayoutHeader`,props:{...q.props,...ea},setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=h(e),r=q(`Layout`,`-layout-header`,di,ni,e,t),i=d(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=r.value,i={"--n-bezier":t};return e.inverted?(i[`--n-color`]=n.headerColorInverted,i[`--n-text-color`]=n.textColorInverted,i[`--n-border-color`]=n.headerBorderColorInverted):(i[`--n-color`]=n.headerColor,i[`--n-text-color`]=n.textColor,i[`--n-border-color`]=n.headerBorderColor),i}),a=n?W(`layout-header`,d(()=>e.inverted?`a`:`b`),i,e):void 0;return{mergedClsPrefix:t,cssVars:n?void 0:i,themeClass:a?.themeClass,onRender:a?.onRender}},render(){let{mergedClsPrefix:e}=this;return this.onRender?.(),S(),c(`div`,{class:C([`${e}-layout-header`,this.themeClass,this.position&&`${e}-layout-header--${this.position}-positioned`,this.bordered&&`${e}-layout-header--bordered`]),style:G(this.cssVars)},[O(()=>this.$slots.default?.())],6)}}),na=J(`layout-sider`,`
 flex-shrink: 0;
 box-sizing: border-box;
 position: relative;
 z-index: 1;
 color: var(--n-text-color);
 transition:
 color .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 min-width .3s var(--n-bezier),
 max-width .3s var(--n-bezier),
 transform .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 background-color: var(--n-color);
 display: flex;
 justify-content: flex-end;
`,[K(`bordered`,[P(`border`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 width: 1px;
 background-color: var(--n-border-color);
 transition: background-color .3s var(--n-bezier);
 `)]),P(`left-placement`,[K(`bordered`,[P(`border`,`
 right: 0;
 `)])]),K(`right-placement`,`
 justify-content: flex-start;
 `,[K(`bordered`,[P(`border`,`
 left: 0;
 `)]),K(`collapsed`,[J(`layout-toggle-button`,[J(`base-icon`,`
 transform: rotate(180deg);
 `)]),J(`layout-toggle-bar`,[V(`&:hover`,[P(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),P(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])])]),J(`layout-toggle-button`,`
 left: 0;
 transform: translateX(-50%) translateY(-50%);
 `,[J(`base-icon`,`
 transform: rotate(0);
 `)]),J(`layout-toggle-bar`,`
 left: -28px;
 transform: rotate(180deg);
 `,[V(`&:hover`,[P(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),P(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})])])]),K(`collapsed`,[J(`layout-toggle-bar`,[V(`&:hover`,[P(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),P(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])]),J(`layout-toggle-button`,[J(`base-icon`,`
 transform: rotate(0);
 `)])]),J(`layout-toggle-button`,`
 transition:
 color .3s var(--n-bezier),
 right .3s var(--n-bezier),
 left .3s var(--n-bezier),
 border-color .3s var(--n-bezier),
 background-color .3s var(--n-bezier);
 cursor: pointer;
 width: 24px;
 height: 24px;
 position: absolute;
 top: 50%;
 right: 0;
 border-radius: 50%;
 display: flex;
 align-items: center;
 justify-content: center;
 font-size: 18px;
 color: var(--n-toggle-button-icon-color);
 border: var(--n-toggle-button-border);
 background-color: var(--n-toggle-button-color);
 box-shadow: 0 2px 4px 0px rgba(0, 0, 0, .06);
 transform: translateX(50%) translateY(-50%);
 z-index: 1;
 `,[J(`base-icon`,`
 transition: transform .3s var(--n-bezier);
 transform: rotate(180deg);
 `)]),J(`layout-toggle-bar`,`
 cursor: pointer;
 height: 72px;
 width: 32px;
 position: absolute;
 top: calc(50% - 36px);
 right: -28px;
 `,[P(`top, bottom`,`
 position: absolute;
 width: 4px;
 border-radius: 2px;
 height: 38px;
 left: 14px;
 transition: 
 background-color .3s var(--n-bezier),
 transform .3s var(--n-bezier);
 `),P(`bottom`,`
 position: absolute;
 top: 34px;
 `),V(`&:hover`,[P(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),P(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})]),P(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color)`}),V(`&:hover`,[P(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color-hover)`})])]),P(`border`,`
 position: absolute;
 top: 0;
 right: 0;
 bottom: 0;
 width: 1px;
 transition: background-color .3s var(--n-bezier);
 `),J(`layout-sider-scroll-container`,`
 flex-grow: 1;
 flex-shrink: 0;
 box-sizing: border-box;
 height: 100%;
 opacity: 0;
 transition: opacity .3s var(--n-bezier);
 max-width: 100%;
 `),K(`show-content`,[J(`layout-sider-scroll-container`,{opacity:1})]),K(`absolute-positioned`,`
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 `)]),ra=[`onClick`],ia=o({props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return S(),c(`div`,{onClick:this.onClick,class:C(`${e}-layout-toggle-bar`)},[z(`div`,{class:C(`${e}-layout-toggle-bar__top`)},null,2),z(`div`,{class:C(`${e}-layout-toggle-bar__bottom`)},null,2)],10,ra)}}),aa=[`onClick`],oa=o({name:`LayoutToggleButton`,props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return S(),c(`div`,{class:C(`${e}-layout-toggle-button`),onClick:this.onClick},[(S(),r(n,{clsPrefix:e},{default:()=>(S(),r(on))},1032,[`clsPrefix`]))],10,aa)}}),sa=[`onTransitionend`],ca={position:ii,bordered:Boolean,collapsedWidth:{type:Number,default:48},width:{type:[Number,String],default:272},contentClass:String,contentStyle:{type:[String,Object],default:``},collapseMode:{type:String,default:`transform`},collapsed:{type:Boolean,default:void 0},defaultCollapsed:Boolean,showCollapsedContent:{type:Boolean,default:!0},showTrigger:{type:[Boolean,String],default:!1},nativeScrollbar:{type:Boolean,default:!0},inverted:Boolean,scrollbarProps:Object,triggerClass:String,triggerStyle:[String,Object],collapsedTriggerClass:String,collapsedTriggerStyle:[String,Object],"onUpdate:collapsed":[Function,Array],onUpdateCollapsed:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,onExpand:[Function,Array],onCollapse:[Function,Array],onScroll:Function},la=o({name:`LayoutSider`,props:{...q.props,...ca},setup(e){let t=Y(si),n=B(null),r=B(null),i=B(e.defaultCollapsed),a=un(ot(e,`collapsed`),i),o=d(()=>rn(a.value?e.collapsedWidth:e.width)),s=d(()=>e.collapseMode===`transform`?{minWidth:rn(e.width)}:{}),c=d(()=>t?t.siderPlacement:`left`),l=0,u=0,f=t=>{let n=t.target;l=n.scrollLeft,u=n.scrollTop,e.onScroll?.(t)};se(()=>{if(e.nativeScrollbar){let e=n.value;e&&(e.scrollTop=u,e.scrollLeft=l)}}),x(ri,{collapsedRef:a,collapseModeRef:ot(e,`collapseMode`)});let{mergedClsPrefixRef:p,inlineThemeDisabled:m}=h(e),g=q(`Layout`,`-layout-sider`,na,ni,e,p),_={scrollTo:function(t,i){if(e.nativeScrollbar){let{value:e}=n;e&&(i===void 0?e.scrollTo(t):e.scrollTo(t,i))}else{let{value:e}=r;e&&e.scrollTo(t,i)}}},v=d(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=g.value,{siderToggleButtonColor:r,siderToggleButtonBorder:i,siderToggleBarColor:a,siderToggleBarColorHover:o}=n,s={"--n-bezier":t,"--n-toggle-button-color":r,"--n-toggle-button-border":i,"--n-toggle-bar-color":a,"--n-toggle-bar-color-hover":o};return e.inverted?(s[`--n-color`]=n.siderColorInverted,s[`--n-text-color`]=n.textColorInverted,s[`--n-border-color`]=n.siderBorderColorInverted,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColorInverted,s.__invertScrollbar=n.__invertScrollbar):(s[`--n-color`]=n.siderColor,s[`--n-text-color`]=n.textColor,s[`--n-border-color`]=n.siderBorderColor,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColor),s}),y=m?W(`layout-sider`,d(()=>e.inverted?`a`:`b`),v,e):void 0;return{scrollableElRef:n,scrollbarInstRef:r,mergedClsPrefix:p,mergedTheme:g,styleMaxWidth:o,mergedCollapsed:a,scrollContainerStyle:s,siderPlacement:c,handleNativeElScroll:f,handleTransitionend:function(t){t.propertyName===`max-width`&&(a.value?e.onAfterLeave?.():e.onAfterEnter?.())},handleTriggerClick:function(){let{"onUpdate:collapsed":t,onUpdateCollapsed:n,onExpand:r,onCollapse:o}=e,{value:s}=a;n&&X(n,!s),t&&X(t,!s),i.value=!s,s?r&&X(r):o&&X(o)},inlineThemeDisabled:m,cssVars:v,themeClass:y?.themeClass,onRender:y?.onRender,..._}},render(){let{mergedClsPrefix:e,mergedCollapsed:t,showTrigger:n}=this;return this.onRender?.(),S(),c(`aside`,{class:C([`${e}-layout-sider`,this.themeClass,`${e}-layout-sider--${this.position}-positioned`,`${e}-layout-sider--${this.siderPlacement}-placement`,this.bordered&&`${e}-layout-sider--bordered`,t&&`${e}-layout-sider--collapsed`,(!t||this.showCollapsedContent)&&`${e}-layout-sider--show-content`]),onTransitionend:this.handleTransitionend,style:G([this.inlineThemeDisabled?void 0:this.cssVars,{maxWidth:this.styleMaxWidth,width:rn(this.width)}])},[this.nativeScrollbar?(S(),c(`div`,{key:1,class:C([`${e}-layout-sider-scroll-container`,this.contentClass]),onScroll:this.handleNativeElScroll,style:G([this.scrollContainerStyle,{overflow:`auto`},this.contentStyle]),ref:`scrollableElRef`},[O(()=>this.$slots.default?.())],46,[`onScroll`])):(S(),r(T,y({key:0},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,style:this.scrollContainerStyle,contentStyle:this.contentStyle,contentClass:this.contentClass,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,builtinThemeOverrides:this.inverted&&this.cssVars.__invertScrollbar===`true`?{colorHover:`rgba(255, 255, 255, .4)`,color:`rgba(255, 255, 255, .3)`}:void 0}),ct(this.$slots),1040,[`onScroll`,`style`,`contentStyle`,`contentClass`,`theme`,`themeOverrides`,`builtinThemeOverrides`])),n?(S(),c(g,{key:2},[n===`bar`?(S(),r(ia,{key:0,clsPrefix:e,class:C(t?this.collapsedTriggerClass:this.triggerClass),style:G(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`])):(S(),r(oa,{key:1,clsPrefix:e,class:C(t?this.collapsedTriggerClass:this.triggerClass),style:G(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`]))],64)):O(()=>null),this.bordered?(S(),c(`div`,{key:4,class:C(`${e}-layout-sider__border`)},null,2)):O(()=>null)],46,sa)}}),Q=u(`n-menu`),ua=u(`n-submenu`),da=u(`n-menu-item-group`),eo=[V(`&::before`,`background-color: var(--n-item-color-hover);`),P(`arrow`,`
 color: var(--n-arrow-color-hover);
 `),P(`icon`,`
 color: var(--n-item-icon-color-hover);
 `),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover);
 `,[V(`a`,`
 color: var(--n-item-text-color-hover);
 `),P(`extra`,`
 color: var(--n-item-text-color-hover);
 `)])],to=[P(`icon`,`
 color: var(--n-item-icon-color-hover-horizontal);
 `),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover-horizontal);
 `,[V(`a`,`
 color: var(--n-item-text-color-hover-horizontal);
 `),P(`extra`,`
 color: var(--n-item-text-color-hover-horizontal);
 `)])],no=V([J(`menu`,`
 background-color: var(--n-color);
 color: var(--n-item-text-color);
 overflow: hidden;
 transition: background-color .3s var(--n-bezier);
 box-sizing: border-box;
 font-size: var(--n-font-size);
 padding-bottom: 6px;
 `,[K(`horizontal`,`
 max-width: 100%;
 width: 100%;
 display: flex;
 overflow: hidden;
 padding-bottom: 0;
 `,[J(`submenu`,`margin: 0;`),J(`menu-item`,`margin: 0;`),J(`menu-item-content`,`
 padding: 0 20px;
 border-bottom: 2px solid #0000;
 `,[V(`&::before`,`display: none;`),K(`selected`,`border-bottom: 2px solid var(--n-border-color-horizontal)`)]),J(`menu-item-content`,[K(`selected`,[P(`icon`,`color: var(--n-item-icon-color-active-horizontal);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-horizontal);
 `,[V(`a`,`color: var(--n-item-text-color-active-horizontal);`),P(`extra`,`color: var(--n-item-text-color-active-horizontal);`)])]),K(`child-active`,`
 border-bottom: 2px solid var(--n-border-color-horizontal);
 `,[J(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `,[V(`a`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `),P(`extra`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `)]),P(`icon`,`
 color: var(--n-item-icon-color-child-active-horizontal);
 `)]),U(`disabled`,[U(`selected, child-active`,[V(`&:focus-within`,to)]),K(`selected`,[$(null,[P(`icon`,`color: var(--n-item-icon-color-active-hover-horizontal);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover-horizontal);
 `,[V(`a`,`color: var(--n-item-text-color-active-hover-horizontal);`),P(`extra`,`color: var(--n-item-text-color-active-hover-horizontal);`)])])]),K(`child-active`,[$(null,[P(`icon`,`color: var(--n-item-icon-color-child-active-hover-horizontal);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover-horizontal);
 `,[V(`a`,`color: var(--n-item-text-color-child-active-hover-horizontal);`),P(`extra`,`color: var(--n-item-text-color-child-active-hover-horizontal);`)])])]),$(`border-bottom: 2px solid var(--n-border-color-horizontal);`,to)]),J(`menu-item-content-header`,[V(`a`,`color: var(--n-item-text-color-horizontal);`)])])]),U(`responsive`,[J(`menu-item-content-header`,`
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),K(`collapsed`,[J(`menu-item-content`,[K(`selected`,[V(`&::before`,`
 background-color: var(--n-item-color-active-collapsed) !important;
 `)]),J(`menu-item-content-header`,`opacity: 0;`),P(`arrow`,`opacity: 0;`),P(`icon`,`color: var(--n-item-icon-color-collapsed);`)])]),J(`menu-item`,`
 height: var(--n-item-height);
 margin-top: 6px;
 position: relative;
 `),J(`menu-item-content`,`
 box-sizing: border-box;
 line-height: 1.75;
 height: 100%;
 display: grid;
 grid-template-areas: "icon content arrow";
 grid-template-columns: auto 1fr auto;
 align-items: center;
 cursor: pointer;
 position: relative;
 padding-right: 18px;
 transition:
 background-color .3s var(--n-bezier),
 padding-left .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 `,[V(`> *`,`z-index: 1;`),V(`&::before`,`
 z-index: auto;
 content: "";
 background-color: #0000;
 position: absolute;
 left: 8px;
 right: 8px;
 top: 0;
 bottom: 0;
 pointer-events: none;
 border-radius: var(--n-border-radius);
 transition: background-color .3s var(--n-bezier);
 `),K(`disabled`,`
 opacity: .45;
 cursor: not-allowed;
 `),K(`collapsed`,[P(`arrow`,`transform: rotate(0);`)]),K(`selected`,[V(`&::before`,`background-color: var(--n-item-color-active);`),P(`arrow`,`color: var(--n-arrow-color-active);`),P(`icon`,`color: var(--n-item-icon-color-active);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-active);
 `,[V(`a`,`color: var(--n-item-text-color-active);`),P(`extra`,`color: var(--n-item-text-color-active);`)])]),K(`child-active`,[J(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active);
 `,[V(`a`,`
 color: var(--n-item-text-color-child-active);
 `),P(`extra`,`
 color: var(--n-item-text-color-child-active);
 `)]),P(`arrow`,`
 color: var(--n-arrow-color-child-active);
 `),P(`icon`,`
 color: var(--n-item-icon-color-child-active);
 `)]),U(`disabled`,[U(`selected, child-active`,[V(`&:focus-within`,eo)]),K(`selected`,[$(null,[P(`arrow`,`color: var(--n-arrow-color-active-hover);`),P(`icon`,`color: var(--n-item-icon-color-active-hover);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover);
 `,[V(`a`,`color: var(--n-item-text-color-active-hover);`),P(`extra`,`color: var(--n-item-text-color-active-hover);`)])])]),K(`child-active`,[$(null,[P(`arrow`,`color: var(--n-arrow-color-child-active-hover);`),P(`icon`,`color: var(--n-item-icon-color-child-active-hover);`),J(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover);
 `,[V(`a`,`color: var(--n-item-text-color-child-active-hover);`),P(`extra`,`color: var(--n-item-text-color-child-active-hover);`)])])]),K(`selected`,[$(null,[V(`&::before`,`background-color: var(--n-item-color-active-hover);`)])]),$(null,eo)]),P(`icon`,`
 grid-area: icon;
 color: var(--n-item-icon-color);
 transition:
 color .3s var(--n-bezier),
 font-size .3s var(--n-bezier),
 margin-right .3s var(--n-bezier);
 box-sizing: content-box;
 display: inline-flex;
 align-items: center;
 justify-content: center;
 `),P(`arrow`,`
 grid-area: arrow;
 font-size: 16px;
 color: var(--n-arrow-color);
 transform: rotate(180deg);
 opacity: 1;
 transition:
 color .3s var(--n-bezier),
 transform 0.2s var(--n-bezier),
 opacity 0.2s var(--n-bezier);
 `),J(`menu-item-content-header`,`
 grid-area: content;
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 opacity: 1;
 white-space: nowrap;
 color: var(--n-item-text-color);
 `,[V(`a`,`
 outline: none;
 text-decoration: none;
 transition: color .3s var(--n-bezier);
 color: var(--n-item-text-color);
 `,[V(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),P(`extra`,`
 font-size: .93em;
 color: var(--n-group-text-color);
 transition: color .3s var(--n-bezier);
 `)])]),J(`submenu`,`
 cursor: pointer;
 position: relative;
 margin-top: 6px;
 `,[J(`menu-item-content`,`
 height: var(--n-item-height);
 `),J(`submenu-children`,`
 overflow: hidden;
 padding: 0;
 `,[de({duration:`.2s`})])]),J(`menu-item-group`,[J(`menu-item-group-title`,`
 margin-top: 6px;
 color: var(--n-group-text-color);
 cursor: default;
 font-size: .93em;
 height: 36px;
 display: flex;
 align-items: center;
 transition:
 padding-left .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)])]),J(`menu-tooltip`,[V(`a`,`
 color: inherit;
 text-decoration: none;
 `)]),J(`menu-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 6px 18px;
 `)]);function $(e,t){return[K(`hover`,e,t),V(`&:hover`,e,t)]}var ro=o({name:`MenuDivider`,setup(){let{mergedClsPrefixRef:e,isHorizontalRef:t}=Y(Q);return()=>t.value?null:(S(),c(`div`,{key:1,class:C(`${e.value}-menu-divider`)},null,2))}}),io=o({name:`ChevronDownFilled`,render(){return(()=>{let e=F(`f3af82a2aab086a5`);return e[0]||=z(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[z(`path`,{d:`M3.20041 5.73966C3.48226 5.43613 3.95681 5.41856 4.26034 5.70041L8 9.22652L11.7397 5.70041C12.0432 5.41856 12.5177 5.43613 12.7996 5.73966C13.0815 6.0432 13.0639 6.51775 12.7603 6.7996L8.51034 10.7996C8.22258 11.0668 7.77743 11.0668 7.48967 10.7996L3.23966 6.7996C2.93613 6.51775 2.91856 6.0432 3.20041 5.73966Z`,fill:`currentColor`})],-1)})()}}),ao=[`onClick`],oo=o({name:`MenuOptionContent`,props:{collapsed:Boolean,disabled:Boolean,title:[String,Function],icon:Function,extra:[String,Function],showArrow:Boolean,childActive:Boolean,hover:Boolean,paddingLeft:Number,selected:Boolean,maxIconSize:{type:Number,required:!0},activeIconSize:{type:Number,required:!0},iconMarginRight:{type:Number,required:!0},clsPrefix:{type:String,required:!0},onClick:Function,tmNode:{type:Object,required:!0},isEllipsisPlaceholder:Boolean},setup(e){let{props:t}=Y(Q);return{menuProps:t,style:d(()=>{let{paddingLeft:t}=e;return{paddingLeft:t&&`${t}px`}}),iconStyle:d(()=>{let{maxIconSize:t,activeIconSize:n,iconMarginRight:r}=e;return{width:`${t}px`,height:`${t}px`,fontSize:`${n}px`,marginRight:`${r}px`}})}},render(){let{clsPrefix:e,tmNode:t,menuProps:{renderIcon:i,renderLabel:a,renderExtra:o,expandIcon:s}}=this,l=i?i(t.rawNode):b(this.icon);return(()=>{let i=F(`7bb10afc6caf8fa4`);return S(),c(`div`,{onClick:e=>{this.onClick?.(e)},role:`none`,class:C([`${e}-menu-item-content`,{[`${e}-menu-item-content--selected`]:this.selected,[`${e}-menu-item-content--collapsed`]:this.collapsed,[`${e}-menu-item-content--child-active`]:this.childActive,[`${e}-menu-item-content--disabled`]:this.disabled,[`${e}-menu-item-content--hover`]:this.hover}]),style:G(this.style)},[O(()=>l&&(S(),c(`div`,{class:C(`${e}-menu-item-content__icon`),style:G(this.iconStyle),role:`none`},[O(()=>[l])],6))),z(`div`,{class:C(`${e}-menu-item-content-header`),role:`none`},[this.isEllipsisPlaceholder?(S(),c(g,{key:0},[O(()=>this.title)],64)):(S(),c(g,{key:1},[a?(S(),c(g,{key:0},[O(()=>a(t.rawNode))],64)):(S(),c(g,{key:1},[O(()=>b(this.title))],64))],64)),this.extra||o?(S(),c(`span`,{key:2,class:C(`${e}-menu-item-content-header__extra`)},[i[0]||=O(` `,-1),o?(S(),c(g,{key:0},[O(()=>o(t.rawNode))],64)):(S(),c(g,{key:1},[O(()=>b(this.extra))],64))],2)):O(()=>null)],2),this.showArrow?(S(),r(n,{key:0,ariaHidden:!0,class:C(`${e}-menu-item-content__arrow`),clsPrefix:e},{default:()=>s?s(t.rawNode):(S(),r(io,{key:1}))},1032,[`class`,`clsPrefix`])):O(()=>null)],14,ao)})()}}),so=8;function co(e){let t=Y(Q),{props:n,mergedCollapsedRef:r}=t,i=Y(ua,null),a=Y(da,null),o=d(()=>n.mode===`horizontal`),s=d(()=>o.value?n.dropdownPlacement:`tmNodes`in e?`right-start`:`right`),c=d(()=>Math.max(n.collapsedIconSize??n.iconSize,n.iconSize));return{dropdownPlacement:s,activeIconSize:d(()=>!o.value&&e.root&&r.value?n.collapsedIconSize??n.iconSize:n.iconSize),maxIconSize:c,paddingLeft:d(()=>{if(o.value)return;let{collapsedWidth:t,indent:s,rootIndent:l}=n,{root:u,isGroup:d}=e,f=l===void 0?s:l;return u?r.value?t/2-c.value/2:f:a&&typeof a.paddingLeftRef.value==`number`?r.value?t/2-c.value/2:s/2+a.paddingLeftRef.value:i&&typeof i.paddingLeftRef.value==`number`?(d?s/2:s)+i.paddingLeftRef.value:0}),iconMarginRight:d(()=>{let{collapsedWidth:t,indent:i,rootIndent:a}=n,{value:s}=c,{root:l}=e;return o.value||!l||!r.value?so:(a===void 0?i:a)+s+so-(t+s)/2}),NMenu:t,NSubmenu:i,NMenuOptionGroup:a}}var lo={internalKey:{type:[String,Number],required:!0},root:Boolean,isGroup:Boolean,level:{type:Number,required:!0},title:[String,Function],extra:[String,Function]},uo={...lo,tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function},es=oe(uo),ts=o({name:`MenuOption`,props:uo,setup(e){let t=co(e),{NSubmenu:n,NMenu:r,NMenuOptionGroup:i}=t,{props:a,mergedClsPrefixRef:o,mergedCollapsedRef:s}=r,c=n?n.mergedDisabledRef:i?i.mergedDisabledRef:{value:!1},l=d(()=>c.value||e.disabled);return{mergedClsPrefix:o,dropdownPlacement:t.dropdownPlacement,paddingLeft:t.paddingLeft,iconMarginRight:t.iconMarginRight,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,mergedTheme:r.mergedThemeRef,menuProps:a,dropdownEnabled:v(()=>e.root&&s.value&&a.mode!==`horizontal`&&!l.value),selected:v(()=>r.mergedValueRef.value===e.internalKey),mergedDisabled:l,handleClick:function(t){l.value||(r.doSelect(e.internalKey,e.tmNode.rawNode),function(t){let{onClick:n}=e;n&&n(t)}(t))}}},render(){let{mergedClsPrefix:e,mergedTheme:t,tmNode:n,menuProps:{renderLabel:i,nodeProps:a}}=this,o=a?.(n.rawNode);return S(),c(`div`,y(o,{role:`menuitem`,class:[`${e}-menu-item`,o?.class]}),[(S(),r(cn,{theme:t.peers.Tooltip,themeOverrides:t.peerOverrides.Tooltip,trigger:`hover`,placement:this.dropdownPlacement,disabled:!this.dropdownEnabled||this.title===void 0,internalExtraClass:[`menu-tooltip`]},{default:()=>i?i(n.rawNode):b(this.title),trigger:()=>(S(),r(oo,{tmNode:n,clsPrefix:e,paddingLeft:this.paddingLeft,iconMarginRight:this.iconMarginRight,maxIconSize:this.maxIconSize,activeIconSize:this.activeIconSize,selected:this.selected,title:this.title,extra:this.extra,disabled:this.mergedDisabled,icon:this.icon,onClick:this.handleClick},null,8,[`tmNode`,`clsPrefix`,`paddingLeft`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`selected`,`title`,`extra`,`disabled`,`icon`,`onClick`]))},1032,[`theme`,`themeOverrides`,`placement`,`disabled`]))],16)}}),ns={...lo,tmNode:{type:Object,required:!0},tmNodes:{type:Array,required:!0}},rs=oe(ns),is=o({name:`MenuOptionGroup`,props:ns,setup(e){let t=co(e),{NSubmenu:n}=t,r=d(()=>n?.mergedDisabledRef.value?!0:e.tmNode.disabled);x(da,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:r});let{mergedClsPrefixRef:i,props:a}=Y(Q);return function(){let{value:n}=i,r=t.paddingLeft.value,{nodeProps:o}=a,s=o?.(e.tmNode.rawNode);return(()=>{let t=F(`45eca6a63be5028b`);return S(),c(`div`,{class:C(`${n}-menu-item-group`),role:`group`},[z(`div`,y(s,{class:[`${n}-menu-item-group-title`,s?.class],style:[s?.style||``,r===void 0?``:`padding-left: ${r}px;`]}),[O(()=>b(e.title)),e.extra?(S(),c(g,{key:0},[t[0]||=O(` `,-1),O(()=>b(e.extra))],64)):O(()=>null)],16),z(`div`,null,[O(()=>e.tmNodes.map(e=>ds(e,a)))])],2)})()}}}),as=[`aria-expanded`,`id`],os=[`aria-expanded`,`id`],ss={...lo,rawNodes:{type:Array,default:()=>[]},tmNodes:{type:Array,default:()=>[]},tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function,domId:String,virtualChildActive:{type:Boolean,default:void 0},isEllipsisPlaceholder:Boolean},cs=oe(ss),ls=o({name:`Submenu`,props:ss,setup(e){let t=co(e),{NMenu:n,NSubmenu:r}=t,{props:i,mergedCollapsedRef:a,mergedThemeRef:o}=n,s=d(()=>{let{disabled:t}=e;return r?.mergedDisabledRef.value||i.disabled?!0:t}),c=B(!1);return x(ua,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:s}),x(da,null),{menuProps:i,mergedTheme:o,doSelect:n.doSelect,inverted:n.invertedRef,isHorizontal:n.isHorizontalRef,mergedClsPrefix:n.mergedClsPrefixRef,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,iconMarginRight:t.iconMarginRight,dropdownPlacement:t.dropdownPlacement,dropdownShow:c,paddingLeft:t.paddingLeft,mergedDisabled:s,mergedValue:n.mergedValueRef,childActive:v(()=>e.virtualChildActive??n.activePathRef.value.includes(e.internalKey)),collapsed:d(()=>i.mode===`horizontal`?!1:a.value?!0:!n.mergedExpandedKeysRef.value.includes(e.internalKey)),dropdownEnabled:d(()=>!s.value&&(i.mode===`horizontal`||a.value)),handlePopoverShowChange:function(e){c.value=e},handleClick:function(){s.value||(a.value||n.toggleExpand(e.internalKey),function(){let{onClick:t}=e;t&&t()}())}}},render(){let{mergedClsPrefix:e,menuProps:{renderIcon:t,renderLabel:n}}=this,i=()=>{let{isHorizontal:e,paddingLeft:t,collapsed:n,mergedDisabled:i,maxIconSize:a,activeIconSize:o,title:s,childActive:l,icon:u,handleClick:d,menuProps:{nodeProps:f},dropdownShow:p,iconMarginRight:m,tmNode:h,mergedClsPrefix:g,isEllipsisPlaceholder:_,extra:v}=this,b=f?.(h.rawNode);return S(),c(`div`,y(b,{class:[`${g}-menu-item`,b?.class],role:`menuitem`}),[(S(),r(oo,{tmNode:h,paddingLeft:t,collapsed:n,disabled:i,iconMarginRight:m,maxIconSize:a,activeIconSize:o,title:s,extra:v,showArrow:!e,childActive:l,clsPrefix:g,icon:u,hover:p,onClick:d,isEllipsisPlaceholder:_},null,8,[`tmNode`,`paddingLeft`,`collapsed`,`disabled`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`title`,`extra`,`showArrow`,`childActive`,`clsPrefix`,`icon`,`hover`,`onClick`,`isEllipsisPlaceholder`]))],16)},a=()=>(S(),r(rt,null,{default:()=>{let{tmNodes:t,collapsed:n}=this;return n?null:(S(),c(`div`,{key:1,class:C(`${e}-submenu-children`),role:`menu`},[O(()=>t.map(e=>ds(e,this.menuProps)))],2))}},1024));return this.root?(S(),r(sn,y({key:2,size:`large`,trigger:`hover`},this.menuProps?.dropdownProps,{themeOverrides:this.mergedTheme.peerOverrides.Dropdown,theme:this.mergedTheme.peers.Dropdown,builtinThemeOverrides:{fontSizeLarge:`14px`,optionIconSizeLarge:`18px`},value:this.mergedValue,disabled:!this.dropdownEnabled,placement:this.dropdownPlacement,keyField:this.menuProps.keyField,labelField:this.menuProps.labelField,childrenField:this.menuProps.childrenField,onUpdateShow:this.handlePopoverShowChange,options:this.rawNodes,onSelect:this.doSelect,inverted:this.inverted,renderIcon:t,renderLabel:n}),{default:()=>(S(),c(`div`,{class:C(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[O(()=>i()),this.isHorizontal?O(()=>null):(S(),c(g,{key:1},[O(()=>a())],64))],10,as))},1040,[`themeOverrides`,`theme`,`value`,`disabled`,`placement`,`keyField`,`labelField`,`childrenField`,`onUpdateShow`,`options`,`onSelect`,`inverted`,`renderIcon`,`renderLabel`])):(S(),c(`div`,{key:3,class:C(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[O(()=>i()),O(()=>a())],10,os))}});function us(e){return e.type===`divider`||e.type===`render`}function ds(e,t){let{rawNode:n}=e,{show:i}=n;if(i===!1)return null;if(us(n))return n.type===`divider`?(S(),r(ro,y({key:e.key},n.props),null,16)):null;let{labelField:a}=t,{key:o,level:c,isGroup:l}=e,u={...n,title:n.title||n[a],extra:n.titleExtra||n.extra,key:o,internalKey:o,level:c,root:c===0,isGroup:l};return e.children?e.isGroup?m(is,s(u,rs,{tmNode:e,tmNodes:e.children,key:o})):m(ls,s(u,cs,{key:o,rawNodes:n[t.childrenField],tmNodes:e.children,tmNode:e})):m(ts,s(u,es,{key:o,tmNode:e}))}var ec={...q.props,options:{type:Array,default:()=>[]},collapsed:{type:Boolean,default:void 0},collapsedWidth:{type:Number,default:48},iconSize:{type:Number,default:20},collapsedIconSize:{type:Number,default:24},rootIndent:Number,indent:{type:Number,default:32},labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},disabledField:{type:String,default:`disabled`},defaultExpandAll:Boolean,defaultExpandedKeys:Array,expandedKeys:Array,value:[String,Number],defaultValue:{type:[String,Number],default:null},mode:{type:String,default:`vertical`},watchProps:{type:Array,default:void 0},disabled:Boolean,show:{type:Boolean,default:!0},inverted:Boolean,"onUpdate:expandedKeys":[Function,Array],onUpdateExpandedKeys:[Function,Array],onUpdateValue:[Function,Array],"onUpdate:value":[Function,Array],expandIcon:Function,renderIcon:Function,renderLabel:Function,renderExtra:Function,dropdownProps:Object,accordion:Boolean,nodeProps:Function,dropdownPlacement:{type:String,default:`bottom`},responsive:Boolean,items:Array,onOpenNamesChange:[Function,Array],onSelect:[Function,Array],onExpandedNamesChange:[Function,Array],expandedNames:Array,defaultExpandedNames:Array},tc=o({name:`Menu`,inheritAttrs:!1,props:ec,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:n}=h(e),i=q(`Menu`,`-menu`,no,st,e,t),a=Y(ri,null),o=d(()=>{let{collapsed:t}=e;if(t!==void 0)return t;if(a){let{collapseModeRef:e,collapsedRef:t}=a;if(e.value===`width`)return t.value??!1}return!1}),s=d(()=>{let{keyField:t,childrenField:n,disabledField:r}=e;return er(e.items||e.options,{getIgnored(e){return us(e)},getChildren(e){return e[n]},getDisabled(e){return e[r]},getKey(e){return e[t]??e.name}})}),c=d(()=>new Set(s.value.treeNodes.map(e=>e.key))),{watchProps:l}=e,u=B(null);l?.includes(`defaultValue`)?L(()=>{u.value=e.defaultValue}):u.value=e.defaultValue;let f=ot(e,`value`),p=un(f,u),m=B([]),g=()=>{m.value=e.defaultExpandAll?s.value.getNonLeafKeys():e.defaultExpandedNames||e.defaultExpandedKeys||s.value.getPath(p.value,{includeSelf:!1}).keyPath};l?.includes(`defaultExpandedKeys`)?L(g):g();let _=tn(e,[`expandedNames`,`expandedKeys`]),v=un(_,m),y=d(()=>s.value.treeNodes),b=d(()=>s.value.getPath(p.value).keyPath);x(Q,{props:e,mergedCollapsedRef:o,mergedThemeRef:i,mergedValueRef:p,mergedExpandedKeysRef:v,activePathRef:b,mergedClsPrefixRef:t,isHorizontalRef:d(()=>e.mode===`horizontal`),invertedRef:ot(e,`inverted`),doSelect:function(t,n){let{"onUpdate:value":r,onUpdateValue:i,onSelect:a}=e;i&&X(i,t,n),r&&X(r,t,n),a&&X(a,t,n),u.value=t},toggleExpand:function(t){let n=Array.from(v.value),r=n.findIndex(e=>e===t);if(~r)n.splice(r,1);else{if(e.accordion&&c.value.has(t)){let e=n.findIndex(e=>c.value.has(e));e>-1&&n.splice(e,1)}n.push(t)}ee(n)}});function ee(t){let{"onUpdate:expandedKeys":n,onUpdateExpandedKeys:r,onExpandedNamesChange:i,onOpenNamesChange:a}=e;n&&X(n,t),r&&X(r,t),i&&X(i,t),a&&X(a,t),m.value=t}let C=t=>{let n=s.value.getPath(t??p.value,{includeSelf:!1}).keyPath;if(!n.length)return;let r=Array.from(v.value),i=new Set([...r,...n]);e.accordion&&c.value.forEach(e=>{i.has(e)&&!n.includes(e)&&i.delete(e)}),ee(Array.from(i))},w=d(()=>{let{inverted:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=i.value,{borderRadius:a,borderColorHorizontal:o,fontSize:s,itemHeight:c,dividerColor:l}=r,u={"--n-divider-color":l,"--n-bezier":n,"--n-font-size":s,"--n-border-color-horizontal":o,"--n-border-radius":a,"--n-item-height":c};return t?(u[`--n-group-text-color`]=r.groupTextColorInverted,u[`--n-color`]=r.colorInverted,u[`--n-item-text-color`]=r.itemTextColorInverted,u[`--n-item-text-color-hover`]=r.itemTextColorHoverInverted,u[`--n-item-text-color-active`]=r.itemTextColorActiveInverted,u[`--n-item-text-color-child-active`]=r.itemTextColorChildActiveInverted,u[`--n-item-text-color-child-active-hover`]=r.itemTextColorChildActiveInverted,u[`--n-item-text-color-active-hover`]=r.itemTextColorActiveHoverInverted,u[`--n-item-icon-color`]=r.itemIconColorInverted,u[`--n-item-icon-color-hover`]=r.itemIconColorHoverInverted,u[`--n-item-icon-color-active`]=r.itemIconColorActiveInverted,u[`--n-item-icon-color-active-hover`]=r.itemIconColorActiveHoverInverted,u[`--n-item-icon-color-child-active`]=r.itemIconColorChildActiveInverted,u[`--n-item-icon-color-child-active-hover`]=r.itemIconColorChildActiveHoverInverted,u[`--n-item-icon-color-collapsed`]=r.itemIconColorCollapsedInverted,u[`--n-item-text-color-horizontal`]=r.itemTextColorHorizontalInverted,u[`--n-item-text-color-hover-horizontal`]=r.itemTextColorHoverHorizontalInverted,u[`--n-item-text-color-active-horizontal`]=r.itemTextColorActiveHorizontalInverted,u[`--n-item-text-color-child-active-horizontal`]=r.itemTextColorChildActiveHorizontalInverted,u[`--n-item-text-color-child-active-hover-horizontal`]=r.itemTextColorChildActiveHoverHorizontalInverted,u[`--n-item-text-color-active-hover-horizontal`]=r.itemTextColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-horizontal`]=r.itemIconColorHorizontalInverted,u[`--n-item-icon-color-hover-horizontal`]=r.itemIconColorHoverHorizontalInverted,u[`--n-item-icon-color-active-horizontal`]=r.itemIconColorActiveHorizontalInverted,u[`--n-item-icon-color-active-hover-horizontal`]=r.itemIconColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-child-active-horizontal`]=r.itemIconColorChildActiveHorizontalInverted,u[`--n-item-icon-color-child-active-hover-horizontal`]=r.itemIconColorChildActiveHoverHorizontalInverted,u[`--n-arrow-color`]=r.arrowColorInverted,u[`--n-arrow-color-hover`]=r.arrowColorHoverInverted,u[`--n-arrow-color-active`]=r.arrowColorActiveInverted,u[`--n-arrow-color-active-hover`]=r.arrowColorActiveHoverInverted,u[`--n-arrow-color-child-active`]=r.arrowColorChildActiveInverted,u[`--n-arrow-color-child-active-hover`]=r.arrowColorChildActiveHoverInverted,u[`--n-item-color-hover`]=r.itemColorHoverInverted,u[`--n-item-color-active`]=r.itemColorActiveInverted,u[`--n-item-color-active-hover`]=r.itemColorActiveHoverInverted,u[`--n-item-color-active-collapsed`]=r.itemColorActiveCollapsedInverted):(u[`--n-group-text-color`]=r.groupTextColor,u[`--n-color`]=r.color,u[`--n-item-text-color`]=r.itemTextColor,u[`--n-item-text-color-hover`]=r.itemTextColorHover,u[`--n-item-text-color-active`]=r.itemTextColorActive,u[`--n-item-text-color-child-active`]=r.itemTextColorChildActive,u[`--n-item-text-color-child-active-hover`]=r.itemTextColorChildActiveHover,u[`--n-item-text-color-active-hover`]=r.itemTextColorActiveHover,u[`--n-item-icon-color`]=r.itemIconColor,u[`--n-item-icon-color-hover`]=r.itemIconColorHover,u[`--n-item-icon-color-active`]=r.itemIconColorActive,u[`--n-item-icon-color-active-hover`]=r.itemIconColorActiveHover,u[`--n-item-icon-color-child-active`]=r.itemIconColorChildActive,u[`--n-item-icon-color-child-active-hover`]=r.itemIconColorChildActiveHover,u[`--n-item-icon-color-collapsed`]=r.itemIconColorCollapsed,u[`--n-item-text-color-horizontal`]=r.itemTextColorHorizontal,u[`--n-item-text-color-hover-horizontal`]=r.itemTextColorHoverHorizontal,u[`--n-item-text-color-active-horizontal`]=r.itemTextColorActiveHorizontal,u[`--n-item-text-color-child-active-horizontal`]=r.itemTextColorChildActiveHorizontal,u[`--n-item-text-color-child-active-hover-horizontal`]=r.itemTextColorChildActiveHoverHorizontal,u[`--n-item-text-color-active-hover-horizontal`]=r.itemTextColorActiveHoverHorizontal,u[`--n-item-icon-color-horizontal`]=r.itemIconColorHorizontal,u[`--n-item-icon-color-hover-horizontal`]=r.itemIconColorHoverHorizontal,u[`--n-item-icon-color-active-horizontal`]=r.itemIconColorActiveHorizontal,u[`--n-item-icon-color-active-hover-horizontal`]=r.itemIconColorActiveHoverHorizontal,u[`--n-item-icon-color-child-active-horizontal`]=r.itemIconColorChildActiveHorizontal,u[`--n-item-icon-color-child-active-hover-horizontal`]=r.itemIconColorChildActiveHoverHorizontal,u[`--n-arrow-color`]=r.arrowColor,u[`--n-arrow-color-hover`]=r.arrowColorHover,u[`--n-arrow-color-active`]=r.arrowColorActive,u[`--n-arrow-color-active-hover`]=r.arrowColorActiveHover,u[`--n-arrow-color-child-active`]=r.arrowColorChildActive,u[`--n-arrow-color-child-active-hover`]=r.arrowColorChildActiveHover,u[`--n-item-color-hover`]=r.itemColorHover,u[`--n-item-color-active`]=r.itemColorActive,u[`--n-item-color-active-hover`]=r.itemColorActiveHover,u[`--n-item-color-active-collapsed`]=r.itemColorActiveCollapsed),u}),T=n?W(`menu`,d(()=>e.inverted?`a`:`b`),w,e):void 0,E=ue(),D=B(null),te=B(null),O=!0,k=()=>{O?O=!1:D.value?.sync({showAllItemsBeforeCalculate:!0})},A=B(-1),j=d(()=>{let t=A.value;return{children:t===-1?[]:e.options.slice(t)}}),ne=d(()=>{let{childrenField:t,disabledField:n,keyField:r}=e;return er([j.value],{getIgnored(e){return us(e)},getChildren(e){return e[t]},getDisabled(e){return e[n]},getKey(e){return e[r]??e.name}})}),M=d(()=>er([{}]).treeNodes[0]);return{mergedClsPrefix:t,controlledExpandedKeys:_,uncontrolledExpanededKeys:m,mergedExpandedKeys:v,uncontrolledValue:u,mergedValue:p,activePath:b,tmNodes:y,mergedTheme:i,mergedCollapsed:o,cssVars:n?void 0:w,themeClass:T?.themeClass,overflowRef:D,counterRef:te,updateCounter:()=>{},onResize:k,onUpdateOverflow:function(e){e||(A.value=-1)},onUpdateCount:function(t){A.value=e.options.length-t},renderCounter:function(){if(A.value===-1)return S(),r(ls,{root:!0,level:0,key:`__ellpisisGroupPlaceholder__`,internalKey:`__ellpisisGroupPlaceholder__`,title:`···`,tmNode:M.value,domId:E,isEllipsisPlaceholder:!0},null,8,[`tmNode`,`domId`]);let e=ne.value.treeNodes[0],t=b.value,n=!!e.children?.some(e=>t.includes(e.key));return S(),r(ls,{level:0,root:!0,key:`__ellpisisGroup__`,internalKey:`__ellpisisGroup__`,title:`···`,virtualChildActive:n,tmNode:e,domId:E,rawNodes:e.rawNode.children||[],tmNodes:e.children||[],isEllipsisPlaceholder:!0},null,8,[`virtualChildActive`,`tmNode`,`domId`,`rawNodes`,`tmNodes`])},getCounter:function(){return document.getElementById(E)},onRender:T?.onRender,showOption:C,deriveResponsiveState:k}},render(){let{mergedClsPrefix:e,mode:t,themeClass:n,onRender:i}=this;i?.();let a=()=>this.tmNodes.map(e=>ds(e,this.$props)),o=t===`horizontal`&&this.responsive,s=()=>m(`div`,y(this.$attrs,{role:t===`horizontal`?`menubar`:`menu`,class:[`${e}-menu`,n,`${e}-menu--${t}`,o&&`${e}-menu--responsive`,this.mergedCollapsed&&`${e}-menu--collapsed`],style:this.cssVars}),o?(S(),r(dn,{key:2,ref:`overflowRef`,onUpdateOverflow:this.onUpdateOverflow,getCounter:this.getCounter,onUpdateCount:this.onUpdateCount,updateCounter:this.updateCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:a,counter:this.renderCounter},1032,[`onUpdateOverflow`,`getCounter`,`onUpdateCount`,`updateCounter`])):a());return o?(S(),r(k,{key:3,onResize:this.onResize},{default:s},1032,[`onResize`])):s()}}),nc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rc=o({name:`CubeOutline`,render:function(e,t){return S(),c(`svg`,nc,t[0]||=[z(`path`,{d:`M448 341.37V170.61A32 32 0 0 0 432.11 143l-152-88.46a47.94 47.94 0 0 0-48.24 0L79.89 143A32 32 0 0 0 64 170.61v170.76A32 32 0 0 0 79.89 369l152 88.46a48 48 0 0 0 48.24 0l152-88.46A32 32 0 0 0 448 341.37z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M69 153.99l187 110l187-110`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M256 463.99v-200`},null,-1)])}}),ic={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},ac=o({name:`DocumentTextOutline`,render:function(e,t){return S(),c(`svg`,ic,t[0]||=[z(`path`,{d:`M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62z`,fill:`none`,stroke:`currentColor`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`path`,{d:`M256 56v120a32 32 0 0 0 32 32h120`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 288h160`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 368h160`},null,-1)])}}),oc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},sc=o({name:`GridOutline`,render:function(e,t){return S(),c(`svg`,oc,t[0]||=[z(`rect`,{x:`48`,y:`48`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`rect`,{x:`288`,y:`48`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`rect`,{x:`48`,y:`288`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`rect`,{x:`288`,y:`288`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),cc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},lc=o({name:`LogOutOutline`,render:function(e,t){return S(),c(`svg`,cc,t[0]||=[z(`path`,{d:`M304 336v40a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V136a40 40 0 0 1 40-40h152c22.09 0 48 17.91 48 40v40`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M368 336l80-80l-80-80`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 256h256`},null,-1)])}}),uc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},dc=o({name:`MenuOutline`,render:function(e,t){return S(),c(`svg`,uc,t[0]||=[z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 160h352`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 256h352`},null,-1),z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 352h352`},null,-1)])}}),el={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},tl=o({name:`PulseOutline`,render:function(e,t){return S(),c(`svg`,el,t[0]||=[z(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M48 320h64l64-256l64 384l64-224l32 96h64`},null,-1),z(`circle`,{cx:`432`,cy:`320`,r:`32`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),nl={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rl=o({name:`SettingsOutline`,render:function(e,t){return S(),c(`svg`,nl,t[0]||=[z(`path`,{d:`M262.29 192.31a64 64 0 1 0 57.4 57.4a64.13 64.13 0 0 0-57.4-57.4zM416.39 256a154.34 154.34 0 0 1-1.53 20.79l45.21 35.46a10.81 10.81 0 0 1 2.45 13.75l-42.77 74a10.81 10.81 0 0 1-13.14 4.59l-44.9-18.08a16.11 16.11 0 0 0-15.17 1.75A164.48 164.48 0 0 1 325 400.8a15.94 15.94 0 0 0-8.82 12.14l-6.73 47.89a11.08 11.08 0 0 1-10.68 9.17h-85.54a11.11 11.11 0 0 1-10.69-8.87l-6.72-47.82a16.07 16.07 0 0 0-9-12.22a155.3 155.3 0 0 1-21.46-12.57a16 16 0 0 0-15.11-1.71l-44.89 18.07a10.81 10.81 0 0 1-13.14-4.58l-42.77-74a10.8 10.8 0 0 1 2.45-13.75l38.21-30a16.05 16.05 0 0 0 6-14.08c-.36-4.17-.58-8.33-.58-12.5s.21-8.27.58-12.35a16 16 0 0 0-6.07-13.94l-38.19-30A10.81 10.81 0 0 1 49.48 186l42.77-74a10.81 10.81 0 0 1 13.14-4.59l44.9 18.08a16.11 16.11 0 0 0 15.17-1.75A164.48 164.48 0 0 1 187 111.2a15.94 15.94 0 0 0 8.82-12.14l6.73-47.89A11.08 11.08 0 0 1 213.23 42h85.54a11.11 11.11 0 0 1 10.69 8.87l6.72 47.82a16.07 16.07 0 0 0 9 12.22a155.3 155.3 0 0 1 21.46 12.57a16 16 0 0 0 15.11 1.71l44.89-18.07a10.81 10.81 0 0 1 13.14 4.58l42.77 74a10.8 10.8 0 0 1-2.45 13.75l-38.21 30a16.05 16.05 0 0 0-6.05 14.08c.33 4.14.55 8.3.55 12.47z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),il={key:0,class:`brand-copy`},al={class:`mobile-drawer-account`},ol={class:`account-copy`},sl={key:0,class:`section-header-scope`},cl={key:1,class:`app-header-leading`},ll={class:`app-title`},ul={class:`account`},dl={class:`account-copy`},eu=[`aria-label`],tu={class:`update-banner-body`},nu=o({__name:`AppLayout`,setup(e){let n=at(),o=A(),s=it(),l=nn(),u=ln(),p=B(!1),h=B(null),v=B(window.innerWidth),y=d(()=>Math.min(320,Math.round(v.value*.86))),b=B(window.innerWidth<1100);function x(e,t,n,r=t){return{label:()=>m(ce,{to:{name:t},custom:!0},{default:({href:t,isExactActive:n,navigate:r})=>m(`a`,{href:t,"aria-current":n?`page`:void 0,onClick:r},e)}),key:r,icon:()=>m(Z,null,{default:()=>m(n)})}}let C=[x(`运行概览`,`dashboard`,sc),x(`连接活动`,`connections`,tr),x(`配置中心`,`orchestration`,ac,`configuration`),x(`资源管理`,`versions`,rc,`resources`),x(`排障中心`,`diagnostics`,tl,`troubleshooting`),x(`面板设置`,`settings`,rl)],w={configuration:{label:`配置中心`,icon:ac,tabs:[{name:`orchestration`,label:`代理配置`},{name:`config`,label:`配置文件`},{name:`backups`,label:`配置备份`},{name:`schema`,label:`配置参考`}]},resources:{label:`资源管理`,icon:rc,tabs:[{name:`versions`,label:`dae 版本`},{name:`geo`,label:`Geo 数据`}]},troubleshooting:{label:`排障中心`,icon:tl,tabs:[{name:`diagnostics`,label:`故障诊断`},{name:`logs`,label:`运行日志`}]}},T=d(()=>w[n.meta.section]),te=d(()=>String(n.meta.section||n.name||`dashboard`)),O=d(()=>String(n.meta.title||`kdae-panel`));async function k(){try{await s.logout(),await o.replace({name:`login`})}catch(e){l.error(e instanceof Error?e.message:`退出登录失败`)}}function M(){s.clearSession(),o.replace({name:`login`}),l.warning(`登录会话已过期，请重新登录`)}function P(){v.value=window.innerWidth,!u.value&&window.innerWidth<1100&&(b.value=!0)}function F(){h.value?.querySelector(`.n-menu-item-content--selected a`)?.focus({preventScroll:!0})}nt(u,()=>{p.value=!1});let I=B(null),re=B(!1);async function ie(){try{I.value=await E(`/api/v1/panel/update`,{timeoutMs:0})}catch{I.value=null}}function L(e){let t=e.detail;I.value&&t&&(I.value.status=t)}return tt(()=>{window.addEventListener(`kdae-panel:auth-expired`,M),window.addEventListener(`kdae-panel:self-update-changed`,L),window.addEventListener(`resize`,P),ie()}),a(()=>{window.removeEventListener(`kdae-panel:auth-expired`,M),window.removeEventListener(`kdae-panel:self-update-changed`,L),window.removeEventListener(`resize`,P)}),(e,a)=>{let o=t(`RouterView`);return S(),r(j(li),{"has-sider":!j(u),class:`app-shell`},{default:D(()=>[j(u)?R(``,!0):(S(),r(j(la),{key:0,class:`app-sidebar`,bordered:``,"collapse-mode":`width`,"collapsed-width":64,width:236,collapsed:b.value,"show-trigger":`bar`,onCollapse:a[0]||=e=>b.value=!0,onExpand:a[1]||=e=>b.value=!1},{default:D(()=>[z(`div`,{class:N([`brand`,{compact:b.value}])},[a[8]||=z(`div`,{class:`brand-mark`},`K`,-1),b.value?R(``,!0):(S(),c(`div`,il,[...a[7]||=[z(`strong`,null,`kdae-panel`,-1),z(`span`,null,`零侵入管理面板`,-1)]]))],2),i(j(tc),{value:te.value,collapsed:b.value,"collapsed-width":64,"collapsed-icon-size":22,options:C},null,8,[`value`,`collapsed`])]),_:1},8,[`collapsed`])),i(j(dt),{show:p.value,"onUpdate:show":a[3]||=e=>p.value=e,placement:`left`,width:y.value,"auto-focus":!1,onAfterEnter:F},{default:D(()=>[i(j(en),{class:`mobile-nav-drawer`,"native-scrollbar":!1,"body-content-style":`padding: 0;`},{footer:D(()=>[z(`div`,al,[i(j(ti),{round:``,size:`small`},{default:D(()=>[f(H(j(s).user?.username?.slice(0,1).toUpperCase()),1)]),_:1}),z(`div`,ol,[z(`strong`,null,H(j(s).user?.username),1),a[9]||=z(`span`,null,`管理员`,-1)]),i(j(_),{quaternary:``,circle:``,title:`退出登录`,"aria-label":`退出登录`,onClick:k},{icon:D(()=>[i(j(Z),null,{default:D(()=>[i(j(lc))]),_:1})]),_:1})])]),default:D(()=>[a[10]||=z(`div`,{class:`brand mobile-drawer-brand`},[z(`div`,{class:`brand-mark`},`K`),z(`div`,{class:`brand-copy`},[z(`strong`,null,`kdae-panel`),z(`span`,null,`零侵入管理面板`)])],-1),z(`div`,{ref_key:`mobileNavRef`,ref:h},[i(j(tc),{value:te.value,options:C,"onUpdate:value":a[2]||=e=>p.value=!1},null,8,[`value`])],512)]),_:1})]),_:1},8,[`show`,`width`]),i(j(li),{class:`app-main`},{default:D(()=>[i(j(ta),{bordered:``,class:N([`app-header`,{"section-header":T.value}])},{default:D(()=>[T.value?(S(),c(`div`,sl,[j(u)?(S(),r(j(_),{key:0,quaternary:``,circle:``,class:`mobile-nav-trigger`,title:`打开导航`,"aria-label":`打开导航`,onClick:a[4]||=e=>p.value=!0},{icon:D(()=>[i(j(Z),null,{default:D(()=>[i(j(dc))]),_:1})]),_:1})):R(``,!0),i(j(Z),{size:`17`},{default:D(()=>[(S(),r(ne(T.value.icon)))]),_:1}),z(`strong`,null,H(T.value.label),1)])):(S(),c(`div`,cl,[j(u)?(S(),r(j(_),{key:0,quaternary:``,circle:``,class:`mobile-nav-trigger`,title:`打开导航`,"aria-label":`打开导航`,onClick:a[5]||=e=>p.value=!0},{icon:D(()=>[i(j(Z),null,{default:D(()=>[i(j(dc))]),_:1})]),_:1})):R(``,!0),z(`div`,ll,[i(j(an),{depth:`3`,class:`eyebrow`},{default:D(()=>[...a[11]||=[f(`KDAE CONTROL PLANE`,-1)]]),_:1}),z(`h1`,null,H(O.value),1)])])),z(`div`,ul,[i(j(ti),{round:``,size:`small`},{default:D(()=>[f(H(j(s).user?.username?.slice(0,1).toUpperCase()),1)]),_:1}),z(`div`,dl,[z(`strong`,null,H(j(s).user?.username),1),a[12]||=z(`span`,null,`管理员`,-1)]),i(j(_),{quaternary:``,circle:``,title:`退出登录`,onClick:k},{icon:D(()=>[i(j(Z),null,{default:D(()=>[i(j(lc))]),_:1})]),_:1})]),T.value?(S(),c(`nav`,{key:2,class:`section-tabs`,"aria-label":`${T.value.label}子页面`},[(S(!0),c(g,null,ee(T.value.tabs,e=>(S(),r(j(ce),{key:e.name,to:{name:e.name},class:N([`section-tab`,{active:j(n).name===e.name}])},{default:D(()=>[f(H(e.label),1)]),_:2},1032,[`to`,`class`]))),128))],8,eu)):R(``,!0)]),_:1},8,[`class`]),i(j(ui),{class:N([`app-content`,{"section-content":T.value}]),"content-style":`padding: var(--page-padding);`},{default:D(()=>[I.value?.check.updateAvailable&&!re.value?(S(),r(j(lt),{key:0,type:`info`,closable:``,class:`update-banner`,onClose:a[6]||=e=>re.value=!0},{default:D(()=>[z(`div`,tu,[z(`span`,null,[a[13]||=f(` 面板有新版本 `,-1),z(`strong`,null,H(I.value.check.latest),1),f(`（当前 `+H(I.value.check.current)+`）。 `,1),I.value.status?.enabled&&I.value.status.updatable?(S(),c(g,{key:0},[f(`升级会替换面板二进制并重启自身，配置与账号数据都会保留。`)],64)):I.value.status&&!I.value.status.enabled?(S(),c(g,{key:1},[f(`可直接在这里启用一键升级，不需要 SSH。`)],64)):I.value.status?.problem?(S(),c(g,{key:2},[f(`当前无法一键升级：`+H(I.value.status.problem),1)],64)):(S(),c(g,{key:3},[f(`当前部署不支持一键升级，可重新执行一键部署命令。`)],64)),a[14]||=z(`a`,{href:`https://github.com/tuoro/kdae-panel/releases/latest`,target:`_blank`,rel:`noopener`},`查看发布说明`,-1)]),i(nr,{payload:I.value,label:`立即升级`},null,8,[`payload`])])]),_:1})):R(``,!0),i(o)]),_:1},8,[`class`])]),_:1})]),_:1},8,[`has-sider`])}}});export{nu as default};