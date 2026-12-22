import{$r as e,An as t,Ar as n,Br as r,Dn as i,Dr as a,G as o,Gt as s,Ir as c,It as l,Lr as u,Mr as d,Nr as f,Pr as p,Pt as m,Q as h,Qr as g,Rr as _,Rt as v,Sn as y,St as b,Ur as x,Vr as S,Vt as C,Y as w,Yr as T,Zr as E,_r as D,_t as O,ai as k,b as ee,cn as te,ct as A,d as ne,di as j,dn as M,dr as N,f as P,fi as F,fr as I,gi as L,gr as R,hi as z,hr as B,in as V,jn as H,jr as U,jt as re,lt as ie,mi as W,mr as G,ni as ae,nn as oe,oi as K,on as se,p as ce,pi as q,qr as le,rn as J,s as ue,si as Y,sn as de,t as et,ti as tt,tn as nt,tt as rt,vn as it,vr as at,xn as ot,yn as X,yr as st,yt as ct}from"./index-DgxQ260-.js";import{t as lt}from"./Alert-Bf5Hqd0Z.js";import{n as ut}from"./Tag-BA-KJ0dk.js";import{n as dt,t as en}from"./DrawerContent-D1wkOQw9.js";import{t as Z}from"./Icon-BhSS71z-.js";import{i as tn,n as nn,r as rn,t as an}from"./text-BSCqVH2P.js";import{a as on,n as sn,r as cn,t as ln}from"./useMobileViewport-Dey3hrVM.js";import{t as un}from"./use-merged-state-VuCDa0ol.js";import{o as dn,t as er}from"./create-Doj9fIXJ.js";import{t as tr}from"./SwapHorizontalOutline-Cp75nrb5.js";import{t as nr}from"./PanelUpdateAction-DbbSzB0V.js";var rr=rt&&`loading`in document.createElement(`img`);function ir(e={}){let{root:t=null}=e;return{hash:`${e.rootMargin||`0px 0px 0px 0px`}-${Array.isArray(e.threshold)?e.threshold.join(`,`):e.threshold??`0`}`,options:{...e,root:(typeof t==`string`?document.querySelector(t):t)||document.documentElement}}}var ar=new WeakMap,or=new WeakMap,sr=new WeakMap,cr=(e,t,n)=>{if(!e)return()=>{};let r=ir(t),{root:i}=r.options,a,o=ar.get(i);o?a=o:(a=new Map,ar.set(i,a));let s,c;a.has(r.hash)?(c=a.get(r.hash))[1].has(e)||(s=c[0],c[1].add(e),s.observe(e)):((s=new IntersectionObserver(e=>{e.forEach(e=>{if(e.isIntersecting){let t=or.get(e.target),n=sr.get(e.target);t&&t(),n&&(n.value=!0)}})},r.options)).observe(e),c=[s,new Set([e])],a.set(r.hash,c));let l=!1,u=()=>{l||(or.delete(e),sr.delete(e),l=!0,c[1].has(e)&&(c[0].unobserve(e),c[1].delete(e)),c[1].size<=0&&a.delete(r.hash),a.size||ar.delete(i))};return or.set(e,u),sr.set(e,n),u},lr=t(`n-avatar-group`),ur=I(`avatar`,`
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
`,[at(N(`&`,`--n-merged-color: var(--n-color-modal);`)),st(N(`&`,`--n-merged-color: var(--n-color-popover);`)),N(`img`,`
 width: 100%;
 height: 100%;
 `),G(`text`,`
 white-space: nowrap;
 display: inline-block;
 position: absolute;
 left: 50%;
 top: 50%;
 `),I(`icon`,`
 vertical-align: bottom;
 font-size: calc(var(--n-merged-size) - 6px);
 `),G(`text`,`line-height: 1.25`)]),dr=[`src`],ei={...J.props,size:[String,Number],src:String,circle:{type:Boolean,default:void 0},objectFit:String,round:{type:Boolean,default:void 0},bordered:{type:Boolean,default:void 0},onError:Function,fallbackSrc:String,intersectionObserverOptions:Object,lazy:Boolean,onLoad:Function,renderPlaceholder:Function,renderFallback:Function,imgProps:Object,color:String},ti=_({name:`Avatar`,props:ei,slots:Object,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:r}=i(e),a=j(!1),o=null,s=j(null),c=j(null),l=()=>{let{value:e}=s;if(e&&(o===null||o!==e.innerHTML)){o=e.innerHTML;let{value:t}=c;if(t){let{offsetWidth:n,offsetHeight:r}=t,{offsetWidth:i,offsetHeight:a}=e,o=.9,s=Math.min(n/i*o,r/a*o,1);e.style.transform=`translateX(-50%) translateY(-50%) scale(${s})`}}},u=S(lr,null),d=n(()=>{let{size:t}=e;if(t)return t;let{size:n}=u||{};return n||`medium`}),f=J(`Avatar`,`-avatar`,ur,w,e,t),p=S(ut,null),m=n(()=>{if(u)return!0;let{round:t,circle:n}=e;return t!==void 0||n!==void 0?t||n:p?p.roundRef.value:!1}),h=n(()=>u?!0:e.bordered||!1),g=n(()=>{let t=d.value,n=m.value,r=h.value,{color:i}=e,{self:{borderRadius:a,fontSize:o,color:s,border:c,colorModal:l,colorPopover:u},common:{cubicBezierEaseInOut:p}}=f.value,g;return g=typeof t==`number`?`${t}px`:f.value.self[D(`height`,t)],{"--n-font-size":o,"--n-border":r?c:`none`,"--n-border-radius":n?`50%`:a,"--n-color":i||s,"--n-color-modal":i||l,"--n-color-popover":i||u,"--n-bezier":p,"--n-merged-size":`var(--n-avatar-size-override, ${g})`}}),_=r?V(`avatar`,n(()=>{let t=d.value,n=m.value,r=h.value,{color:i}=e,a=``;return t&&(a+=typeof t==`number`?`a${t}`:t[0]),n&&(a+=`b`),r&&(a+=`c`),i&&(a+=O(i)),a}),g,e):void 0,v=j(!e.lazy);T(()=>{if(e.lazy&&e.intersectionObserverOptions){let t,n=K(()=>{t?.(),t=void 0,e.lazy&&(t=cr(c.value,e.intersectionObserverOptions,v))});le(()=>{n(),t?.()})}}),k(()=>e.src||e.imgProps?.src,()=>{a.value=!1});let y=j(!e.lazy);return{textRef:s,selfRef:c,mergedRoundRef:m,mergedClsPrefix:t,fitTextTransform:l,cssVars:r?void 0:g,themeClass:_?.themeClass,onRender:_?.onRender,hasLoadError:a,shouldStartLoading:v,loaded:y,mergedOnError:t=>{if(!v.value)return;a.value=!0;let{onError:n,imgProps:{onError:r}={}}=e;n?.(t),r?.(t)},mergedOnLoad:t=>{let{onLoad:n,imgProps:{onLoad:r}={}}=e;n?.(t),r?.(t),y.value=!0}}},render(){let{$slots:e,src:t,mergedClsPrefix:n,lazy:i,onRender:a,loaded:o,hasLoadError:s,imgProps:c={}}=this;a?.();let u,f=!o&&!s&&(this.renderPlaceholder?this.renderPlaceholder():this.$slots.placeholder?.());return u=this.hasLoadError?this.renderFallback?this.renderFallback():m(e.fallback,()=>[(E(),p(`img`,{src:this.fallbackSrc,style:z({objectFit:this.objectFit})},null,12,dr))]):l(e.default,e=>{if(e)return E(),d(b,{key:1,onResize:this.fitTextTransform},{default:()=>(E(),p(`span`,{ref:`textRef`,class:X(`${n}-avatar__text`)},[y(()=>e)],2))},1032,[`onResize`]);if(t||c.src){let e=this.src||c.src;return r(`img`,{...c,loading:rr&&!this.intersectionObserverOptions&&i?`lazy`:`eager`,src:i&&this.intersectionObserverOptions?this.shouldStartLoading?e:void 0:e,"data-image-src":e,onLoad:this.mergedOnLoad,onError:this.mergedOnError,style:[c.style||``,{objectFit:this.objectFit},f?{height:`0`,width:`0`,visibility:`hidden`,position:`absolute`}:``]})}}),E(),p(`span`,{ref:`selfRef`,class:X([`${n}-avatar`,this.themeClass]),style:z(this.cssVars)},[y(()=>u),y(()=>i&&f)],6)}}),ni=oe({name:`Layout`,common:de,peers:{Scrollbar:se},self:function(e){let{baseColor:t,textColor2:n,bodyColor:r,cardColor:i,dividerColor:a,actionColor:o,scrollbarColor:s,scrollbarColorHover:c,invertedColor:l}=e;return{textColor:n,textColorInverted:`#FFF`,color:r,colorEmbedded:o,headerColor:i,headerColorInverted:l,footerColor:o,footerColorInverted:l,headerBorderColor:a,headerBorderColorInverted:l,footerBorderColor:a,footerBorderColorInverted:l,siderBorderColor:a,siderBorderColorInverted:l,siderColor:i,siderColorInverted:l,siderToggleButtonBorder:`1px solid ${a}`,siderToggleButtonColor:t,siderToggleButtonIconColor:n,siderToggleButtonIconColorInverted:n,siderToggleBarColor:M(r,s),siderToggleBarColorHover:M(r,c),__invertScrollbar:`true`}}}),ri=t(`n-layout-sider`),ii={type:String,default:`static`},ai=I(`layout`,`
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
`,[I(`layout-scroll-container`,`
 overflow-x: hidden;
 box-sizing: border-box;
 height: 100%;
 `),B(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),oi={embedded:Boolean,position:ii,nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,onScroll:Function,contentClass:String,contentStyle:{type:[String,Object],default:``},hasSider:Boolean,siderPlacement:{type:String,default:`left`}},si=t(`n-layout`);function ci(e){return _({name:e?`LayoutContent`:`Layout`,props:{...J.props,...oi},setup(e){let t=j(null),r=j(null),{mergedClsPrefixRef:a,inlineThemeDisabled:o}=i(e),s=J(`Layout`,`-layout`,ai,ni,e,a);g(si,e);let c=0,l=0,u=t=>{let n=t.target;c=n.scrollLeft,l=n.scrollTop,e.onScroll?.(t)};re(()=>{if(e.nativeScrollbar){let e=t.value;e&&(e.scrollTop=l,e.scrollLeft=c)}});let d={display:`flex`,flexWrap:`nowrap`,width:`100%`,flexDirection:`row`},f={scrollTo:function(n,i){if(e.nativeScrollbar){let{value:e}=t;e&&(i===void 0?e.scrollTo(n):e.scrollTo(n,i))}else{let{value:e}=r;e&&e.scrollTo(n,i)}}},p=n(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=s.value;return{"--n-bezier":t,"--n-color":e.embedded?n.colorEmbedded:n.color,"--n-text-color":n.textColor}}),m=o?V(`layout`,n(()=>e.embedded?`e`:``),p,e):void 0;return{mergedClsPrefix:a,scrollableElRef:t,scrollbarInstRef:r,hasSiderStyle:d,mergedTheme:s,handleNativeElScroll:u,cssVars:o?void 0:p,themeClass:m?.themeClass,onRender:m?.onRender,...f}},render(){let{mergedClsPrefix:t,hasSider:n}=this;this.onRender?.();let r=n?this.hasSiderStyle:void 0,i=[this.themeClass,e&&`${t}-layout-content`,`${t}-layout`,`${t}-layout--${this.position}-positioned`];return E(),p(`div`,{class:X(i),style:z(this.cssVars)},[this.nativeScrollbar?(E(),p(`div`,{key:0,ref:`scrollableElRef`,class:X([`${t}-layout-scroll-container`,this.contentClass]),style:z([this.contentStyle,r]),onScroll:this.handleNativeElScroll},[y(()=>this.$slots.default?.())],46,[`onScroll`])):(E(),d(ct,x({key:1},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,contentClass:this.contentClass,contentStyle:[this.contentStyle,r]}),ot(this.$slots),1040,[`onScroll`,`theme`,`themeOverrides`,`contentClass`,`contentStyle`]))],6)}})}var li=ci(!1),ui=ci(!0),di=I(`layout-header`,`
 transition:
 color .3s var(--n-bezier),
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier),
 border-color .3s var(--n-bezier);
 box-sizing: border-box;
 width: 100%;
 background-color: var(--n-color);
 color: var(--n-text-color);
`,[B(`absolute-positioned`,`
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 `),B(`bordered`,`
 border-bottom: solid 1px var(--n-border-color);
 `)]),ea={position:ii,inverted:Boolean,bordered:Boolean},ta=_({name:`LayoutHeader`,props:{...J.props,...ea},setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:r}=i(e),a=J(`Layout`,`-layout-header`,di,ni,e,t),o=n(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=a.value,r={"--n-bezier":t};return e.inverted?(r[`--n-color`]=n.headerColorInverted,r[`--n-text-color`]=n.textColorInverted,r[`--n-border-color`]=n.headerBorderColorInverted):(r[`--n-color`]=n.headerColor,r[`--n-text-color`]=n.textColor,r[`--n-border-color`]=n.headerBorderColor),r}),s=r?V(`layout-header`,n(()=>e.inverted?`a`:`b`),o,e):void 0;return{mergedClsPrefix:t,cssVars:r?void 0:o,themeClass:s?.themeClass,onRender:s?.onRender}},render(){let{mergedClsPrefix:e}=this;return this.onRender?.(),E(),p(`div`,{class:X([`${e}-layout-header`,this.themeClass,this.position&&`${e}-layout-header--${this.position}-positioned`,this.bordered&&`${e}-layout-header--bordered`]),style:z(this.cssVars)},[y(()=>this.$slots.default?.())],6)}}),na=I(`layout-sider`,`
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
`,[B(`bordered`,[G(`border`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 width: 1px;
 background-color: var(--n-border-color);
 transition: background-color .3s var(--n-bezier);
 `)]),G(`left-placement`,[B(`bordered`,[G(`border`,`
 right: 0;
 `)])]),B(`right-placement`,`
 justify-content: flex-start;
 `,[B(`bordered`,[G(`border`,`
 left: 0;
 `)]),B(`collapsed`,[I(`layout-toggle-button`,[I(`base-icon`,`
 transform: rotate(180deg);
 `)]),I(`layout-toggle-bar`,[N(`&:hover`,[G(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),G(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])])]),I(`layout-toggle-button`,`
 left: 0;
 transform: translateX(-50%) translateY(-50%);
 `,[I(`base-icon`,`
 transform: rotate(0);
 `)]),I(`layout-toggle-bar`,`
 left: -28px;
 transform: rotate(180deg);
 `,[N(`&:hover`,[G(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),G(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})])])]),B(`collapsed`,[I(`layout-toggle-bar`,[N(`&:hover`,[G(`top`,{transform:`rotate(-12deg) scale(1.15) translateY(-2px)`}),G(`bottom`,{transform:`rotate(12deg) scale(1.15) translateY(2px)`})])]),I(`layout-toggle-button`,[I(`base-icon`,`
 transform: rotate(0);
 `)])]),I(`layout-toggle-button`,`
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
 `,[I(`base-icon`,`
 transition: transform .3s var(--n-bezier);
 transform: rotate(180deg);
 `)]),I(`layout-toggle-bar`,`
 cursor: pointer;
 height: 72px;
 width: 32px;
 position: absolute;
 top: calc(50% - 36px);
 right: -28px;
 `,[G(`top, bottom`,`
 position: absolute;
 width: 4px;
 border-radius: 2px;
 height: 38px;
 left: 14px;
 transition: 
 background-color .3s var(--n-bezier),
 transform .3s var(--n-bezier);
 `),G(`bottom`,`
 position: absolute;
 top: 34px;
 `),N(`&:hover`,[G(`top`,{transform:`rotate(12deg) scale(1.15) translateY(-2px)`}),G(`bottom`,{transform:`rotate(-12deg) scale(1.15) translateY(2px)`})]),G(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color)`}),N(`&:hover`,[G(`top, bottom`,{backgroundColor:`var(--n-toggle-bar-color-hover)`})])]),G(`border`,`
 position: absolute;
 top: 0;
 right: 0;
 bottom: 0;
 width: 1px;
 transition: background-color .3s var(--n-bezier);
 `),I(`layout-sider-scroll-container`,`
 flex-grow: 1;
 flex-shrink: 0;
 box-sizing: border-box;
 height: 100%;
 opacity: 0;
 transition: opacity .3s var(--n-bezier);
 max-width: 100%;
 `),B(`show-content`,[I(`layout-sider-scroll-container`,{opacity:1})]),B(`absolute-positioned`,`
 position: absolute;
 left: 0;
 top: 0;
 bottom: 0;
 `)]),ra=[`onClick`],ia=_({props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return E(),p(`div`,{onClick:this.onClick,class:X(`${e}-layout-toggle-bar`)},[U(`div`,{class:X(`${e}-layout-toggle-bar__top`)},null,2),U(`div`,{class:X(`${e}-layout-toggle-bar__bottom`)},null,2)],10,ra)}}),aa=[`onClick`],oa=_({name:`LayoutToggleButton`,props:{clsPrefix:{type:String,required:!0},onClick:Function},render(){let{clsPrefix:e}=this;return E(),p(`div`,{class:X(`${e}-layout-toggle-button`),onClick:this.onClick},[(E(),d(nt,{clsPrefix:e},{default:()=>(E(),d(on))},1032,[`clsPrefix`]))],10,aa)}}),sa=[`onTransitionend`],ca={position:ii,bordered:Boolean,collapsedWidth:{type:Number,default:48},width:{type:[Number,String],default:272},contentClass:String,contentStyle:{type:[String,Object],default:``},collapseMode:{type:String,default:`transform`},collapsed:{type:Boolean,default:void 0},defaultCollapsed:Boolean,showCollapsedContent:{type:Boolean,default:!0},showTrigger:{type:[Boolean,String],default:!1},nativeScrollbar:{type:Boolean,default:!0},inverted:Boolean,scrollbarProps:Object,triggerClass:String,triggerStyle:[String,Object],collapsedTriggerClass:String,collapsedTriggerStyle:[String,Object],"onUpdate:collapsed":[Function,Array],onUpdateCollapsed:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,onExpand:[Function,Array],onCollapse:[Function,Array],onScroll:Function},la=_({name:`LayoutSider`,props:{...J.props,...ca},setup(e){let t=S(si),r=j(null),a=j(null),o=j(e.defaultCollapsed),s=un(F(e,`collapsed`),o),c=n(()=>rn(s.value?e.collapsedWidth:e.width)),l=n(()=>e.collapseMode===`transform`?{minWidth:rn(e.width)}:{}),u=n(()=>t?t.siderPlacement:`left`),d=0,f=0,p=t=>{let n=t.target;d=n.scrollLeft,f=n.scrollTop,e.onScroll?.(t)};re(()=>{if(e.nativeScrollbar){let e=r.value;e&&(e.scrollTop=f,e.scrollLeft=d)}}),g(ri,{collapsedRef:s,collapseModeRef:F(e,`collapseMode`)});let{mergedClsPrefixRef:m,inlineThemeDisabled:h}=i(e),_=J(`Layout`,`-layout-sider`,na,ni,e,m),v={scrollTo:function(t,n){if(e.nativeScrollbar){let{value:e}=r;e&&(n===void 0?e.scrollTo(t):e.scrollTo(t,n))}else{let{value:e}=a;e&&e.scrollTo(t,n)}}},y=n(()=>{let{common:{cubicBezierEaseInOut:t},self:n}=_.value,{siderToggleButtonColor:r,siderToggleButtonBorder:i,siderToggleBarColor:a,siderToggleBarColorHover:o}=n,s={"--n-bezier":t,"--n-toggle-button-color":r,"--n-toggle-button-border":i,"--n-toggle-bar-color":a,"--n-toggle-bar-color-hover":o};return e.inverted?(s[`--n-color`]=n.siderColorInverted,s[`--n-text-color`]=n.textColorInverted,s[`--n-border-color`]=n.siderBorderColorInverted,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColorInverted,s.__invertScrollbar=n.__invertScrollbar):(s[`--n-color`]=n.siderColor,s[`--n-text-color`]=n.textColor,s[`--n-border-color`]=n.siderBorderColor,s[`--n-toggle-button-icon-color`]=n.siderToggleButtonIconColor),s}),b=h?V(`layout-sider`,n(()=>e.inverted?`a`:`b`),y,e):void 0;return{scrollableElRef:r,scrollbarInstRef:a,mergedClsPrefix:m,mergedTheme:_,styleMaxWidth:c,mergedCollapsed:s,scrollContainerStyle:l,siderPlacement:u,handleNativeElScroll:p,handleTransitionend:function(t){t.propertyName===`max-width`&&(s.value?e.onAfterLeave?.():e.onAfterEnter?.())},handleTriggerClick:function(){let{"onUpdate:collapsed":t,onUpdateCollapsed:n,onExpand:r,onCollapse:i}=e,{value:a}=s;n&&C(n,!a),t&&C(t,!a),o.value=!a,a?r&&C(r):i&&C(i)},inlineThemeDisabled:h,cssVars:y,themeClass:b?.themeClass,onRender:b?.onRender,...v}},render(){let{mergedClsPrefix:e,mergedCollapsed:t,showTrigger:n}=this;return this.onRender?.(),E(),p(`aside`,{class:X([`${e}-layout-sider`,this.themeClass,`${e}-layout-sider--${this.position}-positioned`,`${e}-layout-sider--${this.siderPlacement}-placement`,this.bordered&&`${e}-layout-sider--bordered`,t&&`${e}-layout-sider--collapsed`,(!t||this.showCollapsedContent)&&`${e}-layout-sider--show-content`]),onTransitionend:this.handleTransitionend,style:z([this.inlineThemeDisabled?void 0:this.cssVars,{maxWidth:this.styleMaxWidth,width:rn(this.width)}])},[this.nativeScrollbar?(E(),p(`div`,{key:1,class:X([`${e}-layout-sider-scroll-container`,this.contentClass]),onScroll:this.handleNativeElScroll,style:z([this.scrollContainerStyle,{overflow:`auto`},this.contentStyle]),ref:`scrollableElRef`},[y(()=>this.$slots.default?.())],46,[`onScroll`])):(E(),d(ct,x({key:0},this.scrollbarProps,{onScroll:this.onScroll,ref:`scrollbarInstRef`,style:this.scrollContainerStyle,contentStyle:this.contentStyle,contentClass:this.contentClass,theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar,builtinThemeOverrides:this.inverted&&this.cssVars.__invertScrollbar===`true`?{colorHover:`rgba(255, 255, 255, .4)`,color:`rgba(255, 255, 255, .3)`}:void 0}),ot(this.$slots),1040,[`onScroll`,`style`,`contentStyle`,`contentClass`,`theme`,`themeOverrides`,`builtinThemeOverrides`])),n?(E(),p(a,{key:2},[n===`bar`?(E(),d(ia,{key:0,clsPrefix:e,class:X(t?this.collapsedTriggerClass:this.triggerClass),style:z(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`])):(E(),d(oa,{key:1,clsPrefix:e,class:X(t?this.collapsedTriggerClass:this.triggerClass),style:z(t?this.collapsedTriggerStyle:this.triggerStyle),onClick:this.handleTriggerClick},null,8,[`clsPrefix`,`class`,`style`,`onClick`]))],64)):y(()=>null),this.bordered?(E(),p(`div`,{key:4,class:X(`${e}-layout-sider__border`)},null,2)):y(()=>null)],46,sa)}}),Q=t(`n-menu`),ua=t(`n-submenu`),da=t(`n-menu-item-group`),eo=[N(`&::before`,`background-color: var(--n-item-color-hover);`),G(`arrow`,`
 color: var(--n-arrow-color-hover);
 `),G(`icon`,`
 color: var(--n-item-icon-color-hover);
 `),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover);
 `,[N(`a`,`
 color: var(--n-item-text-color-hover);
 `),G(`extra`,`
 color: var(--n-item-text-color-hover);
 `)])],to=[G(`icon`,`
 color: var(--n-item-icon-color-hover-horizontal);
 `),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-hover-horizontal);
 `,[N(`a`,`
 color: var(--n-item-text-color-hover-horizontal);
 `),G(`extra`,`
 color: var(--n-item-text-color-hover-horizontal);
 `)])],no=N([I(`menu`,`
 background-color: var(--n-color);
 color: var(--n-item-text-color);
 overflow: hidden;
 transition: background-color .3s var(--n-bezier);
 box-sizing: border-box;
 font-size: var(--n-font-size);
 padding-bottom: 6px;
 `,[B(`horizontal`,`
 max-width: 100%;
 width: 100%;
 display: flex;
 overflow: hidden;
 padding-bottom: 0;
 `,[I(`submenu`,`margin: 0;`),I(`menu-item`,`margin: 0;`),I(`menu-item-content`,`
 padding: 0 20px;
 border-bottom: 2px solid #0000;
 `,[N(`&::before`,`display: none;`),B(`selected`,`border-bottom: 2px solid var(--n-border-color-horizontal)`)]),I(`menu-item-content`,[B(`selected`,[G(`icon`,`color: var(--n-item-icon-color-active-horizontal);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-horizontal);
 `,[N(`a`,`color: var(--n-item-text-color-active-horizontal);`),G(`extra`,`color: var(--n-item-text-color-active-horizontal);`)])]),B(`child-active`,`
 border-bottom: 2px solid var(--n-border-color-horizontal);
 `,[I(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `,[N(`a`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `),G(`extra`,`
 color: var(--n-item-text-color-child-active-horizontal);
 `)]),G(`icon`,`
 color: var(--n-item-icon-color-child-active-horizontal);
 `)]),R(`disabled`,[R(`selected, child-active`,[N(`&:focus-within`,to)]),B(`selected`,[$(null,[G(`icon`,`color: var(--n-item-icon-color-active-hover-horizontal);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover-horizontal);
 `,[N(`a`,`color: var(--n-item-text-color-active-hover-horizontal);`),G(`extra`,`color: var(--n-item-text-color-active-hover-horizontal);`)])])]),B(`child-active`,[$(null,[G(`icon`,`color: var(--n-item-icon-color-child-active-hover-horizontal);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover-horizontal);
 `,[N(`a`,`color: var(--n-item-text-color-child-active-hover-horizontal);`),G(`extra`,`color: var(--n-item-text-color-child-active-hover-horizontal);`)])])]),$(`border-bottom: 2px solid var(--n-border-color-horizontal);`,to)]),I(`menu-item-content-header`,[N(`a`,`color: var(--n-item-text-color-horizontal);`)])])]),R(`responsive`,[I(`menu-item-content-header`,`
 overflow: hidden;
 text-overflow: ellipsis;
 `)]),B(`collapsed`,[I(`menu-item-content`,[B(`selected`,[N(`&::before`,`
 background-color: var(--n-item-color-active-collapsed) !important;
 `)]),I(`menu-item-content-header`,`opacity: 0;`),G(`arrow`,`opacity: 0;`),G(`icon`,`color: var(--n-item-icon-color-collapsed);`)])]),I(`menu-item`,`
 height: var(--n-item-height);
 margin-top: 6px;
 position: relative;
 `),I(`menu-item-content`,`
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
 `,[N(`> *`,`z-index: 1;`),N(`&::before`,`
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
 `),B(`disabled`,`
 opacity: .45;
 cursor: not-allowed;
 `),B(`collapsed`,[G(`arrow`,`transform: rotate(0);`)]),B(`selected`,[N(`&::before`,`background-color: var(--n-item-color-active);`),G(`arrow`,`color: var(--n-arrow-color-active);`),G(`icon`,`color: var(--n-item-icon-color-active);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-active);
 `,[N(`a`,`color: var(--n-item-text-color-active);`),G(`extra`,`color: var(--n-item-text-color-active);`)])]),B(`child-active`,[I(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active);
 `,[N(`a`,`
 color: var(--n-item-text-color-child-active);
 `),G(`extra`,`
 color: var(--n-item-text-color-child-active);
 `)]),G(`arrow`,`
 color: var(--n-arrow-color-child-active);
 `),G(`icon`,`
 color: var(--n-item-icon-color-child-active);
 `)]),R(`disabled`,[R(`selected, child-active`,[N(`&:focus-within`,eo)]),B(`selected`,[$(null,[G(`arrow`,`color: var(--n-arrow-color-active-hover);`),G(`icon`,`color: var(--n-item-icon-color-active-hover);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-active-hover);
 `,[N(`a`,`color: var(--n-item-text-color-active-hover);`),G(`extra`,`color: var(--n-item-text-color-active-hover);`)])])]),B(`child-active`,[$(null,[G(`arrow`,`color: var(--n-arrow-color-child-active-hover);`),G(`icon`,`color: var(--n-item-icon-color-child-active-hover);`),I(`menu-item-content-header`,`
 color: var(--n-item-text-color-child-active-hover);
 `,[N(`a`,`color: var(--n-item-text-color-child-active-hover);`),G(`extra`,`color: var(--n-item-text-color-child-active-hover);`)])])]),B(`selected`,[$(null,[N(`&::before`,`background-color: var(--n-item-color-active-hover);`)])]),$(null,eo)]),G(`icon`,`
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
 `),G(`arrow`,`
 grid-area: arrow;
 font-size: 16px;
 color: var(--n-arrow-color);
 transform: rotate(180deg);
 opacity: 1;
 transition:
 color .3s var(--n-bezier),
 transform 0.2s var(--n-bezier),
 opacity 0.2s var(--n-bezier);
 `),I(`menu-item-content-header`,`
 grid-area: content;
 transition:
 color .3s var(--n-bezier),
 opacity .3s var(--n-bezier);
 opacity: 1;
 white-space: nowrap;
 color: var(--n-item-text-color);
 `,[N(`a`,`
 outline: none;
 text-decoration: none;
 transition: color .3s var(--n-bezier);
 color: var(--n-item-text-color);
 `,[N(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),G(`extra`,`
 font-size: .93em;
 color: var(--n-group-text-color);
 transition: color .3s var(--n-bezier);
 `)])]),I(`submenu`,`
 cursor: pointer;
 position: relative;
 margin-top: 6px;
 `,[I(`menu-item-content`,`
 height: var(--n-item-height);
 `),I(`submenu-children`,`
 overflow: hidden;
 padding: 0;
 `,[A({duration:`.2s`})])]),I(`menu-item-group`,[I(`menu-item-group-title`,`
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
 `)])]),I(`menu-tooltip`,[N(`a`,`
 color: inherit;
 text-decoration: none;
 `)]),I(`menu-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 6px 18px;
 `)]);function $(e,t){return[B(`hover`,e,t),N(`&:hover`,e,t)]}var ro=_({name:`MenuDivider`,setup(){let{mergedClsPrefixRef:e,isHorizontalRef:t}=S(Q);return()=>t.value?null:(E(),p(`div`,{key:1,class:X(`${e.value}-menu-divider`)},null,2))}}),io=_({name:`ChevronDownFilled`,render(){return(()=>{let e=it(`f3af82a2aab086a5`);return e[0]||=U(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[U(`path`,{d:`M3.20041 5.73966C3.48226 5.43613 3.95681 5.41856 4.26034 5.70041L8 9.22652L11.7397 5.70041C12.0432 5.41856 12.5177 5.43613 12.7996 5.73966C13.0815 6.0432 13.0639 6.51775 12.7603 6.7996L8.51034 10.7996C8.22258 11.0668 7.77743 11.0668 7.48967 10.7996L3.23966 6.7996C2.93613 6.51775 2.91856 6.0432 3.20041 5.73966Z`,fill:`currentColor`})],-1)})()}}),ao=[`onClick`],oo=_({name:`MenuOptionContent`,props:{collapsed:Boolean,disabled:Boolean,title:[String,Function],icon:Function,extra:[String,Function],showArrow:Boolean,childActive:Boolean,hover:Boolean,paddingLeft:Number,selected:Boolean,maxIconSize:{type:Number,required:!0},activeIconSize:{type:Number,required:!0},iconMarginRight:{type:Number,required:!0},clsPrefix:{type:String,required:!0},onClick:Function,tmNode:{type:Object,required:!0},isEllipsisPlaceholder:Boolean},setup(e){let{props:t}=S(Q);return{menuProps:t,style:n(()=>{let{paddingLeft:t}=e;return{paddingLeft:t&&`${t}px`}}),iconStyle:n(()=>{let{maxIconSize:t,activeIconSize:n,iconMarginRight:r}=e;return{width:`${t}px`,height:`${t}px`,fontSize:`${n}px`,marginRight:`${r}px`}})}},render(){let{clsPrefix:e,tmNode:t,menuProps:{renderIcon:n,renderLabel:r,renderExtra:i,expandIcon:o}}=this,s=n?n(t.rawNode):h(this.icon);return(()=>{let n=it(`7bb10afc6caf8fa4`);return E(),p(`div`,{onClick:e=>{this.onClick?.(e)},role:`none`,class:X([`${e}-menu-item-content`,{[`${e}-menu-item-content--selected`]:this.selected,[`${e}-menu-item-content--collapsed`]:this.collapsed,[`${e}-menu-item-content--child-active`]:this.childActive,[`${e}-menu-item-content--disabled`]:this.disabled,[`${e}-menu-item-content--hover`]:this.hover}]),style:z(this.style)},[y(()=>s&&(E(),p(`div`,{class:X(`${e}-menu-item-content__icon`),style:z(this.iconStyle),role:`none`},[y(()=>[s])],6))),U(`div`,{class:X(`${e}-menu-item-content-header`),role:`none`},[this.isEllipsisPlaceholder?(E(),p(a,{key:0},[y(()=>this.title)],64)):(E(),p(a,{key:1},[r?(E(),p(a,{key:0},[y(()=>r(t.rawNode))],64)):(E(),p(a,{key:1},[y(()=>h(this.title))],64))],64)),this.extra||i?(E(),p(`span`,{key:2,class:X(`${e}-menu-item-content-header__extra`)},[n[0]||=y(` `,-1),i?(E(),p(a,{key:0},[y(()=>i(t.rawNode))],64)):(E(),p(a,{key:1},[y(()=>h(this.extra))],64))],2)):y(()=>null)],2),this.showArrow?(E(),d(nt,{key:0,ariaHidden:!0,class:X(`${e}-menu-item-content__arrow`),clsPrefix:e},{default:()=>o?o(t.rawNode):(E(),d(io,{key:1}))},1032,[`class`,`clsPrefix`])):y(()=>null)],14,ao)})()}}),so=8;function co(e){let t=S(Q),{props:r,mergedCollapsedRef:i}=t,a=S(ua,null),o=S(da,null),s=n(()=>r.mode===`horizontal`),c=n(()=>s.value?r.dropdownPlacement:`tmNodes`in e?`right-start`:`right`),l=n(()=>Math.max(r.collapsedIconSize??r.iconSize,r.iconSize));return{dropdownPlacement:c,activeIconSize:n(()=>!s.value&&e.root&&i.value?r.collapsedIconSize??r.iconSize:r.iconSize),maxIconSize:l,paddingLeft:n(()=>{if(s.value)return;let{collapsedWidth:t,indent:n,rootIndent:c}=r,{root:u,isGroup:d}=e,f=c===void 0?n:c;return u?i.value?t/2-l.value/2:f:o&&typeof o.paddingLeftRef.value==`number`?i.value?t/2-l.value/2:n/2+o.paddingLeftRef.value:a&&typeof a.paddingLeftRef.value==`number`?(d?n/2:n)+a.paddingLeftRef.value:0}),iconMarginRight:n(()=>{let{collapsedWidth:t,indent:n,rootIndent:a}=r,{value:o}=l,{root:c}=e;return s.value||!c||!i.value?so:(a===void 0?n:a)+o+so-(t+o)/2}),NMenu:t,NSubmenu:a,NMenuOptionGroup:o}}var lo={internalKey:{type:[String,Number],required:!0},root:Boolean,isGroup:Boolean,level:{type:Number,required:!0},title:[String,Function],extra:[String,Function]},uo={...lo,tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function},es=H(uo),ts=_({name:`MenuOption`,props:uo,setup(e){let t=co(e),{NSubmenu:r,NMenu:i,NMenuOptionGroup:a}=t,{props:o,mergedClsPrefixRef:c,mergedCollapsedRef:l}=i,u=r?r.mergedDisabledRef:a?a.mergedDisabledRef:{value:!1},d=n(()=>u.value||e.disabled);return{mergedClsPrefix:c,dropdownPlacement:t.dropdownPlacement,paddingLeft:t.paddingLeft,iconMarginRight:t.iconMarginRight,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,mergedTheme:i.mergedThemeRef,menuProps:o,dropdownEnabled:s(()=>e.root&&l.value&&o.mode!==`horizontal`&&!d.value),selected:s(()=>i.mergedValueRef.value===e.internalKey),mergedDisabled:d,handleClick:function(t){d.value||(i.doSelect(e.internalKey,e.tmNode.rawNode),function(t){let{onClick:n}=e;n&&n(t)}(t))}}},render(){let{mergedClsPrefix:e,mergedTheme:t,tmNode:n,menuProps:{renderLabel:r,nodeProps:i}}=this,a=i?.(n.rawNode);return E(),p(`div`,x(a,{role:`menuitem`,class:[`${e}-menu-item`,a?.class]}),[(E(),d(cn,{theme:t.peers.Tooltip,themeOverrides:t.peerOverrides.Tooltip,trigger:`hover`,placement:this.dropdownPlacement,disabled:!this.dropdownEnabled||this.title===void 0,internalExtraClass:[`menu-tooltip`]},{default:()=>r?r(n.rawNode):h(this.title),trigger:()=>(E(),d(oo,{tmNode:n,clsPrefix:e,paddingLeft:this.paddingLeft,iconMarginRight:this.iconMarginRight,maxIconSize:this.maxIconSize,activeIconSize:this.activeIconSize,selected:this.selected,title:this.title,extra:this.extra,disabled:this.mergedDisabled,icon:this.icon,onClick:this.handleClick},null,8,[`tmNode`,`clsPrefix`,`paddingLeft`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`selected`,`title`,`extra`,`disabled`,`icon`,`onClick`]))},1032,[`theme`,`themeOverrides`,`placement`,`disabled`]))],16)}}),ns={...lo,tmNode:{type:Object,required:!0},tmNodes:{type:Array,required:!0}},rs=H(ns),is=_({name:`MenuOptionGroup`,props:ns,setup(e){let t=co(e),{NSubmenu:r}=t,i=n(()=>r?.mergedDisabledRef.value?!0:e.tmNode.disabled);g(da,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:i});let{mergedClsPrefixRef:o,props:s}=S(Q);return function(){let{value:n}=o,r=t.paddingLeft.value,{nodeProps:i}=s,c=i?.(e.tmNode.rawNode);return(()=>{let t=it(`45eca6a63be5028b`);return E(),p(`div`,{class:X(`${n}-menu-item-group`),role:`group`},[U(`div`,x(c,{class:[`${n}-menu-item-group-title`,c?.class],style:[c?.style||``,r===void 0?``:`padding-left: ${r}px;`]}),[y(()=>h(e.title)),e.extra?(E(),p(a,{key:0},[t[0]||=y(` `,-1),y(()=>h(e.extra))],64)):y(()=>null)],16),U(`div`,null,[y(()=>e.tmNodes.map(e=>ds(e,s)))])],2)})()}}}),as=[`aria-expanded`,`id`],os=[`aria-expanded`,`id`],ss={...lo,rawNodes:{type:Array,default:()=>[]},tmNodes:{type:Array,default:()=>[]},tmNode:{type:Object,required:!0},disabled:Boolean,icon:Function,onClick:Function,domId:String,virtualChildActive:{type:Boolean,default:void 0},isEllipsisPlaceholder:Boolean},cs=H(ss),ls=_({name:`Submenu`,props:ss,setup(e){let t=co(e),{NMenu:r,NSubmenu:i}=t,{props:a,mergedCollapsedRef:o,mergedThemeRef:c}=r,l=n(()=>{let{disabled:t}=e;return i?.mergedDisabledRef.value||a.disabled?!0:t}),u=j(!1);return g(ua,{paddingLeftRef:t.paddingLeft,mergedDisabledRef:l}),g(da,null),{menuProps:a,mergedTheme:c,doSelect:r.doSelect,inverted:r.invertedRef,isHorizontal:r.isHorizontalRef,mergedClsPrefix:r.mergedClsPrefixRef,maxIconSize:t.maxIconSize,activeIconSize:t.activeIconSize,iconMarginRight:t.iconMarginRight,dropdownPlacement:t.dropdownPlacement,dropdownShow:u,paddingLeft:t.paddingLeft,mergedDisabled:l,mergedValue:r.mergedValueRef,childActive:s(()=>e.virtualChildActive??r.activePathRef.value.includes(e.internalKey)),collapsed:n(()=>a.mode===`horizontal`?!1:o.value?!0:!r.mergedExpandedKeysRef.value.includes(e.internalKey)),dropdownEnabled:n(()=>!l.value&&(a.mode===`horizontal`||o.value)),handlePopoverShowChange:function(e){u.value=e},handleClick:function(){l.value||(o.value||r.toggleExpand(e.internalKey),function(){let{onClick:t}=e;t&&t()}())}}},render(){let{mergedClsPrefix:e,menuProps:{renderIcon:t,renderLabel:n}}=this,r=()=>{let{isHorizontal:e,paddingLeft:t,collapsed:n,mergedDisabled:r,maxIconSize:i,activeIconSize:a,title:o,childActive:s,icon:c,handleClick:l,menuProps:{nodeProps:u},dropdownShow:f,iconMarginRight:m,tmNode:h,mergedClsPrefix:g,isEllipsisPlaceholder:_,extra:v}=this,y=u?.(h.rawNode);return E(),p(`div`,x(y,{class:[`${g}-menu-item`,y?.class],role:`menuitem`}),[(E(),d(oo,{tmNode:h,paddingLeft:t,collapsed:n,disabled:r,iconMarginRight:m,maxIconSize:i,activeIconSize:a,title:o,extra:v,showArrow:!e,childActive:s,clsPrefix:g,icon:c,hover:f,onClick:l,isEllipsisPlaceholder:_},null,8,[`tmNode`,`paddingLeft`,`collapsed`,`disabled`,`iconMarginRight`,`maxIconSize`,`activeIconSize`,`title`,`extra`,`showArrow`,`childActive`,`clsPrefix`,`icon`,`hover`,`onClick`,`isEllipsisPlaceholder`]))],16)},i=()=>(E(),d(ie,null,{default:()=>{let{tmNodes:t,collapsed:n}=this;return n?null:(E(),p(`div`,{key:1,class:X(`${e}-submenu-children`),role:`menu`},[y(()=>t.map(e=>ds(e,this.menuProps)))],2))}},1024));return this.root?(E(),d(sn,x({key:2,size:`large`,trigger:`hover`},this.menuProps?.dropdownProps,{themeOverrides:this.mergedTheme.peerOverrides.Dropdown,theme:this.mergedTheme.peers.Dropdown,builtinThemeOverrides:{fontSizeLarge:`14px`,optionIconSizeLarge:`18px`},value:this.mergedValue,disabled:!this.dropdownEnabled,placement:this.dropdownPlacement,keyField:this.menuProps.keyField,labelField:this.menuProps.labelField,childrenField:this.menuProps.childrenField,onUpdateShow:this.handlePopoverShowChange,options:this.rawNodes,onSelect:this.doSelect,inverted:this.inverted,renderIcon:t,renderLabel:n}),{default:()=>(E(),p(`div`,{class:X(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[y(()=>r()),this.isHorizontal?y(()=>null):(E(),p(a,{key:1},[y(()=>i())],64))],10,as))},1040,[`themeOverrides`,`theme`,`value`,`disabled`,`placement`,`keyField`,`labelField`,`childrenField`,`onUpdateShow`,`options`,`onSelect`,`inverted`,`renderIcon`,`renderLabel`])):(E(),p(`div`,{key:3,class:X(`${e}-submenu`),role:`menu`,"aria-expanded":!this.collapsed,id:this.domId},[y(()=>r()),y(()=>i())],10,os))}});function us(e){return e.type===`divider`||e.type===`render`}function ds(e,t){let{rawNode:n}=e,{show:i}=n;if(i===!1)return null;if(us(n))return n.type===`divider`?(E(),d(ro,x({key:e.key},n.props),null,16)):null;let{labelField:a}=t,{key:o,level:s,isGroup:c}=e,l={...n,title:n.title||n[a],extra:n.titleExtra||n.extra,key:o,internalKey:o,level:s,root:s===0,isGroup:c};return e.children?e.isGroup?r(is,v(l,rs,{tmNode:e,tmNodes:e.children,key:o})):r(ls,v(l,cs,{key:o,rawNodes:n[t.childrenField],tmNodes:e.children,tmNode:e})):r(ts,v(l,es,{key:o,tmNode:e}))}var ec={...J.props,options:{type:Array,default:()=>[]},collapsed:{type:Boolean,default:void 0},collapsedWidth:{type:Number,default:48},iconSize:{type:Number,default:20},collapsedIconSize:{type:Number,default:24},rootIndent:Number,indent:{type:Number,default:32},labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},disabledField:{type:String,default:`disabled`},defaultExpandAll:Boolean,defaultExpandedKeys:Array,expandedKeys:Array,value:[String,Number],defaultValue:{type:[String,Number],default:null},mode:{type:String,default:`vertical`},watchProps:{type:Array,default:void 0},disabled:Boolean,show:{type:Boolean,default:!0},inverted:Boolean,"onUpdate:expandedKeys":[Function,Array],onUpdateExpandedKeys:[Function,Array],onUpdateValue:[Function,Array],"onUpdate:value":[Function,Array],expandIcon:Function,renderIcon:Function,renderLabel:Function,renderExtra:Function,dropdownProps:Object,accordion:Boolean,nodeProps:Function,dropdownPlacement:{type:String,default:`bottom`},responsive:Boolean,items:Array,onOpenNamesChange:[Function,Array],onSelect:[Function,Array],onExpandedNamesChange:[Function,Array],expandedNames:Array,defaultExpandedNames:Array},tc=_({name:`Menu`,inheritAttrs:!1,props:ec,setup(e){let{mergedClsPrefixRef:t,inlineThemeDisabled:r}=i(e),a=J(`Menu`,`-menu`,no,ee,e,t),o=S(ri,null),s=n(()=>{let{collapsed:t}=e;if(t!==void 0)return t;if(o){let{collapseModeRef:e,collapsedRef:t}=o;if(e.value===`width`)return t.value??!1}return!1}),c=n(()=>{let{keyField:t,childrenField:n,disabledField:r}=e;return er(e.items||e.options,{getIgnored(e){return us(e)},getChildren(e){return e[n]},getDisabled(e){return e[r]},getKey(e){return e[t]??e.name}})}),l=n(()=>new Set(c.value.treeNodes.map(e=>e.key))),{watchProps:u}=e,f=j(null);u?.includes(`defaultValue`)?K(()=>{f.value=e.defaultValue}):f.value=e.defaultValue;let p=F(e,`value`),m=un(p,f),h=j([]),_=()=>{h.value=e.defaultExpandAll?c.value.getNonLeafKeys():e.defaultExpandedNames||e.defaultExpandedKeys||c.value.getPath(m.value,{includeSelf:!1}).keyPath};u?.includes(`defaultExpandedKeys`)?K(_):_();let v=tn(e,[`expandedNames`,`expandedKeys`]),y=un(v,h),b=n(()=>c.value.treeNodes),x=n(()=>c.value.getPath(m.value).keyPath);g(Q,{props:e,mergedCollapsedRef:s,mergedThemeRef:a,mergedValueRef:m,mergedExpandedKeysRef:y,activePathRef:x,mergedClsPrefixRef:t,isHorizontalRef:n(()=>e.mode===`horizontal`),invertedRef:F(e,`inverted`),doSelect:function(t,n){let{"onUpdate:value":r,onUpdateValue:i,onSelect:a}=e;i&&C(i,t,n),r&&C(r,t,n),a&&C(a,t,n),f.value=t},toggleExpand:function(t){let n=Array.from(y.value),r=n.findIndex(e=>e===t);if(~r)n.splice(r,1);else{if(e.accordion&&l.value.has(t)){let e=n.findIndex(e=>l.value.has(e));e>-1&&n.splice(e,1)}n.push(t)}w(n)}});function w(t){let{"onUpdate:expandedKeys":n,onUpdateExpandedKeys:r,onExpandedNamesChange:i,onOpenNamesChange:a}=e;n&&C(n,t),r&&C(r,t),i&&C(i,t),a&&C(a,t),h.value=t}let T=t=>{let n=c.value.getPath(t??m.value,{includeSelf:!1}).keyPath;if(!n.length)return;let r=Array.from(y.value),i=new Set([...r,...n]);e.accordion&&l.value.forEach(e=>{i.has(e)&&!n.includes(e)&&i.delete(e)}),w(Array.from(i))},D=n(()=>{let{inverted:t}=e,{common:{cubicBezierEaseInOut:n},self:r}=a.value,{borderRadius:i,borderColorHorizontal:o,fontSize:s,itemHeight:c,dividerColor:l}=r,u={"--n-divider-color":l,"--n-bezier":n,"--n-font-size":s,"--n-border-color-horizontal":o,"--n-border-radius":i,"--n-item-height":c};return t?(u[`--n-group-text-color`]=r.groupTextColorInverted,u[`--n-color`]=r.colorInverted,u[`--n-item-text-color`]=r.itemTextColorInverted,u[`--n-item-text-color-hover`]=r.itemTextColorHoverInverted,u[`--n-item-text-color-active`]=r.itemTextColorActiveInverted,u[`--n-item-text-color-child-active`]=r.itemTextColorChildActiveInverted,u[`--n-item-text-color-child-active-hover`]=r.itemTextColorChildActiveInverted,u[`--n-item-text-color-active-hover`]=r.itemTextColorActiveHoverInverted,u[`--n-item-icon-color`]=r.itemIconColorInverted,u[`--n-item-icon-color-hover`]=r.itemIconColorHoverInverted,u[`--n-item-icon-color-active`]=r.itemIconColorActiveInverted,u[`--n-item-icon-color-active-hover`]=r.itemIconColorActiveHoverInverted,u[`--n-item-icon-color-child-active`]=r.itemIconColorChildActiveInverted,u[`--n-item-icon-color-child-active-hover`]=r.itemIconColorChildActiveHoverInverted,u[`--n-item-icon-color-collapsed`]=r.itemIconColorCollapsedInverted,u[`--n-item-text-color-horizontal`]=r.itemTextColorHorizontalInverted,u[`--n-item-text-color-hover-horizontal`]=r.itemTextColorHoverHorizontalInverted,u[`--n-item-text-color-active-horizontal`]=r.itemTextColorActiveHorizontalInverted,u[`--n-item-text-color-child-active-horizontal`]=r.itemTextColorChildActiveHorizontalInverted,u[`--n-item-text-color-child-active-hover-horizontal`]=r.itemTextColorChildActiveHoverHorizontalInverted,u[`--n-item-text-color-active-hover-horizontal`]=r.itemTextColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-horizontal`]=r.itemIconColorHorizontalInverted,u[`--n-item-icon-color-hover-horizontal`]=r.itemIconColorHoverHorizontalInverted,u[`--n-item-icon-color-active-horizontal`]=r.itemIconColorActiveHorizontalInverted,u[`--n-item-icon-color-active-hover-horizontal`]=r.itemIconColorActiveHoverHorizontalInverted,u[`--n-item-icon-color-child-active-horizontal`]=r.itemIconColorChildActiveHorizontalInverted,u[`--n-item-icon-color-child-active-hover-horizontal`]=r.itemIconColorChildActiveHoverHorizontalInverted,u[`--n-arrow-color`]=r.arrowColorInverted,u[`--n-arrow-color-hover`]=r.arrowColorHoverInverted,u[`--n-arrow-color-active`]=r.arrowColorActiveInverted,u[`--n-arrow-color-active-hover`]=r.arrowColorActiveHoverInverted,u[`--n-arrow-color-child-active`]=r.arrowColorChildActiveInverted,u[`--n-arrow-color-child-active-hover`]=r.arrowColorChildActiveHoverInverted,u[`--n-item-color-hover`]=r.itemColorHoverInverted,u[`--n-item-color-active`]=r.itemColorActiveInverted,u[`--n-item-color-active-hover`]=r.itemColorActiveHoverInverted,u[`--n-item-color-active-collapsed`]=r.itemColorActiveCollapsedInverted):(u[`--n-group-text-color`]=r.groupTextColor,u[`--n-color`]=r.color,u[`--n-item-text-color`]=r.itemTextColor,u[`--n-item-text-color-hover`]=r.itemTextColorHover,u[`--n-item-text-color-active`]=r.itemTextColorActive,u[`--n-item-text-color-child-active`]=r.itemTextColorChildActive,u[`--n-item-text-color-child-active-hover`]=r.itemTextColorChildActiveHover,u[`--n-item-text-color-active-hover`]=r.itemTextColorActiveHover,u[`--n-item-icon-color`]=r.itemIconColor,u[`--n-item-icon-color-hover`]=r.itemIconColorHover,u[`--n-item-icon-color-active`]=r.itemIconColorActive,u[`--n-item-icon-color-active-hover`]=r.itemIconColorActiveHover,u[`--n-item-icon-color-child-active`]=r.itemIconColorChildActive,u[`--n-item-icon-color-child-active-hover`]=r.itemIconColorChildActiveHover,u[`--n-item-icon-color-collapsed`]=r.itemIconColorCollapsed,u[`--n-item-text-color-horizontal`]=r.itemTextColorHorizontal,u[`--n-item-text-color-hover-horizontal`]=r.itemTextColorHoverHorizontal,u[`--n-item-text-color-active-horizontal`]=r.itemTextColorActiveHorizontal,u[`--n-item-text-color-child-active-horizontal`]=r.itemTextColorChildActiveHorizontal,u[`--n-item-text-color-child-active-hover-horizontal`]=r.itemTextColorChildActiveHoverHorizontal,u[`--n-item-text-color-active-hover-horizontal`]=r.itemTextColorActiveHoverHorizontal,u[`--n-item-icon-color-horizontal`]=r.itemIconColorHorizontal,u[`--n-item-icon-color-hover-horizontal`]=r.itemIconColorHoverHorizontal,u[`--n-item-icon-color-active-horizontal`]=r.itemIconColorActiveHorizontal,u[`--n-item-icon-color-active-hover-horizontal`]=r.itemIconColorActiveHoverHorizontal,u[`--n-item-icon-color-child-active-horizontal`]=r.itemIconColorChildActiveHorizontal,u[`--n-item-icon-color-child-active-hover-horizontal`]=r.itemIconColorChildActiveHoverHorizontal,u[`--n-arrow-color`]=r.arrowColor,u[`--n-arrow-color-hover`]=r.arrowColorHover,u[`--n-arrow-color-active`]=r.arrowColorActive,u[`--n-arrow-color-active-hover`]=r.arrowColorActiveHover,u[`--n-arrow-color-child-active`]=r.arrowColorChildActive,u[`--n-arrow-color-child-active-hover`]=r.arrowColorChildActiveHover,u[`--n-item-color-hover`]=r.itemColorHover,u[`--n-item-color-active`]=r.itemColorActive,u[`--n-item-color-active-hover`]=r.itemColorActiveHover,u[`--n-item-color-active-collapsed`]=r.itemColorActiveCollapsed),u}),O=r?V(`menu`,n(()=>e.inverted?`a`:`b`),D,e):void 0,k=te(),A=j(null),ne=j(null),M=!0,N=()=>{M?M=!1:A.value?.sync({showAllItemsBeforeCalculate:!0})},P=j(-1),I=n(()=>{let t=P.value;return{children:t===-1?[]:e.options.slice(t)}}),L=n(()=>{let{childrenField:t,disabledField:n,keyField:r}=e;return er([I.value],{getIgnored(e){return us(e)},getChildren(e){return e[t]},getDisabled(e){return e[n]},getKey(e){return e[r]??e.name}})}),R=n(()=>er([{}]).treeNodes[0]);return{mergedClsPrefix:t,controlledExpandedKeys:v,uncontrolledExpanededKeys:h,mergedExpandedKeys:y,uncontrolledValue:f,mergedValue:m,activePath:x,tmNodes:b,mergedTheme:a,mergedCollapsed:s,cssVars:r?void 0:D,themeClass:O?.themeClass,overflowRef:A,counterRef:ne,updateCounter:()=>{},onResize:N,onUpdateOverflow:function(e){e||(P.value=-1)},onUpdateCount:function(t){P.value=e.options.length-t},renderCounter:function(){if(P.value===-1)return E(),d(ls,{root:!0,level:0,key:`__ellpisisGroupPlaceholder__`,internalKey:`__ellpisisGroupPlaceholder__`,title:`···`,tmNode:R.value,domId:k,isEllipsisPlaceholder:!0},null,8,[`tmNode`,`domId`]);let e=L.value.treeNodes[0],t=x.value,n=!!e.children?.some(e=>t.includes(e.key));return E(),d(ls,{level:0,root:!0,key:`__ellpisisGroup__`,internalKey:`__ellpisisGroup__`,title:`···`,virtualChildActive:n,tmNode:e,domId:k,rawNodes:e.rawNode.children||[],tmNodes:e.children||[],isEllipsisPlaceholder:!0},null,8,[`virtualChildActive`,`tmNode`,`domId`,`rawNodes`,`tmNodes`])},getCounter:function(){return document.getElementById(k)},onRender:O?.onRender,showOption:T,deriveResponsiveState:N}},render(){let{mergedClsPrefix:e,mode:t,themeClass:n,onRender:i}=this;i?.();let a=()=>this.tmNodes.map(e=>ds(e,this.$props)),o=t===`horizontal`&&this.responsive,s=()=>r(`div`,x(this.$attrs,{role:t===`horizontal`?`menubar`:`menu`,class:[`${e}-menu`,n,`${e}-menu--${t}`,o&&`${e}-menu--responsive`,this.mergedCollapsed&&`${e}-menu--collapsed`],style:this.cssVars}),o?(E(),d(dn,{key:2,ref:`overflowRef`,onUpdateOverflow:this.onUpdateOverflow,getCounter:this.getCounter,onUpdateCount:this.onUpdateCount,updateCounter:this.updateCounter,style:{width:`100%`,display:`flex`,overflow:`hidden`}},{default:a,counter:this.renderCounter},1032,[`onUpdateOverflow`,`getCounter`,`onUpdateCount`,`updateCounter`])):a());return o?(E(),d(b,{key:3,onResize:this.onResize},{default:s},1032,[`onResize`])):s()}}),nc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rc=_({name:`CubeOutline`,render:function(e,t){return E(),p(`svg`,nc,t[0]||=[U(`path`,{d:`M448 341.37V170.61A32 32 0 0 0 432.11 143l-152-88.46a47.94 47.94 0 0 0-48.24 0L79.89 143A32 32 0 0 0 64 170.61v170.76A32 32 0 0 0 79.89 369l152 88.46a48 48 0 0 0 48.24 0l152-88.46A32 32 0 0 0 448 341.37z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M69 153.99l187 110l187-110`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M256 463.99v-200`},null,-1)])}}),ic={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},ac=_({name:`DocumentTextOutline`,render:function(e,t){return E(),p(`svg`,ic,t[0]||=[U(`path`,{d:`M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62z`,fill:`none`,stroke:`currentColor`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`path`,{d:`M256 56v120a32 32 0 0 0 32 32h120`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 288h160`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 368h160`},null,-1)])}}),oc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},sc=_({name:`GridOutline`,render:function(e,t){return E(),p(`svg`,oc,t[0]||=[U(`rect`,{x:`48`,y:`48`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`rect`,{x:`288`,y:`48`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`rect`,{x:`48`,y:`288`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`rect`,{x:`288`,y:`288`,width:`176`,height:`176`,rx:`20`,ry:`20`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),cc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},lc=_({name:`LogOutOutline`,render:function(e,t){return E(),p(`svg`,cc,t[0]||=[U(`path`,{d:`M304 336v40a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V136a40 40 0 0 1 40-40h152c22.09 0 48 17.91 48 40v40`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M368 336l80-80l-80-80`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M176 256h256`},null,-1)])}}),uc={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},dc=_({name:`MenuOutline`,render:function(e,t){return E(),p(`svg`,uc,t[0]||=[U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 160h352`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 256h352`},null,-1),U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-miterlimit":`10`,"stroke-width":`32`,d:`M80 352h352`},null,-1)])}}),el={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},tl=_({name:`PulseOutline`,render:function(e,t){return E(),p(`svg`,el,t[0]||=[U(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`,d:`M48 320h64l64-256l64 384l64-224l32 96h64`},null,-1),U(`circle`,{cx:`432`,cy:`320`,r:`32`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),nl={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rl=_({name:`SettingsOutline`,render:function(e,t){return E(),p(`svg`,nl,t[0]||=[U(`path`,{d:`M262.29 192.31a64 64 0 1 0 57.4 57.4a64.13 64.13 0 0 0-57.4-57.4zM416.39 256a154.34 154.34 0 0 1-1.53 20.79l45.21 35.46a10.81 10.81 0 0 1 2.45 13.75l-42.77 74a10.81 10.81 0 0 1-13.14 4.59l-44.9-18.08a16.11 16.11 0 0 0-15.17 1.75A164.48 164.48 0 0 1 325 400.8a15.94 15.94 0 0 0-8.82 12.14l-6.73 47.89a11.08 11.08 0 0 1-10.68 9.17h-85.54a11.11 11.11 0 0 1-10.69-8.87l-6.72-47.82a16.07 16.07 0 0 0-9-12.22a155.3 155.3 0 0 1-21.46-12.57a16 16 0 0 0-15.11-1.71l-44.89 18.07a10.81 10.81 0 0 1-13.14-4.58l-42.77-74a10.8 10.8 0 0 1 2.45-13.75l38.21-30a16.05 16.05 0 0 0 6-14.08c-.36-4.17-.58-8.33-.58-12.5s.21-8.27.58-12.35a16 16 0 0 0-6.07-13.94l-38.19-30A10.81 10.81 0 0 1 49.48 186l42.77-74a10.81 10.81 0 0 1 13.14-4.59l44.9 18.08a16.11 16.11 0 0 0 15.17-1.75A164.48 164.48 0 0 1 187 111.2a15.94 15.94 0 0 0 8.82-12.14l6.73-47.89A11.08 11.08 0 0 1 213.23 42h85.54a11.11 11.11 0 0 1 10.69 8.87l6.72 47.82a16.07 16.07 0 0 0 9 12.22a155.3 155.3 0 0 1 21.46 12.57a16 16 0 0 0 15.11 1.71l44.89-18.07a10.81 10.81 0 0 1 13.14 4.58l42.77 74a10.8 10.8 0 0 1-2.45 13.75l-38.21 30a16.05 16.05 0 0 0-6.05 14.08c.33 4.14.55 8.3.55 12.47z`,fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`32`},null,-1)])}}),il={key:0,class:`brand-copy`},al={class:`mobile-drawer-account`},ol={class:`account-copy`},sl={key:0,class:`section-header-scope`},cl={key:1,class:`app-header-leading`},ll={class:`app-title`},ul={class:`account`},dl={class:`account-copy`},eu=[`aria-label`],tu={class:`update-banner-body`},nu=_({__name:`AppLayout`,setup(t){let i=P(),s=ce(),l=et(),m=nn(),h=ln(),g=j(!1),_=j(null),v=j(window.innerWidth),y=n(()=>Math.min(320,Math.round(v.value*.86))),b=j(window.innerWidth<1100);function x(e,t,n,i=t){return{label:()=>r(ne,{to:{name:t},custom:!0},{default:({href:t,isExactActive:n,navigate:i})=>r(`a`,{href:t,"aria-current":n?`page`:void 0,onClick:i},e)}),key:i,icon:()=>r(Z,null,{default:()=>r(n)})}}let S=[x(`运行概览`,`dashboard`,sc),x(`连接活动`,`connections`,tr),x(`配置中心`,`orchestration`,ac,`configuration`),x(`资源管理`,`versions`,rc,`resources`),x(`排障中心`,`diagnostics`,tl,`troubleshooting`),x(`面板设置`,`settings`,rl)],C={configuration:{label:`配置中心`,icon:ac,tabs:[{name:`orchestration`,label:`代理配置`},{name:`config`,label:`配置文件`},{name:`backups`,label:`配置备份`},{name:`schema`,label:`配置参考`}]},resources:{label:`资源管理`,icon:rc,tabs:[{name:`versions`,label:`dae 版本`},{name:`geo`,label:`Geo 数据`}]},troubleshooting:{label:`排障中心`,icon:tl,tabs:[{name:`diagnostics`,label:`故障诊断`},{name:`logs`,label:`运行日志`}]}},w=n(()=>C[i.meta.section]),D=n(()=>String(i.meta.section||i.name||`dashboard`)),O=n(()=>String(i.meta.title||`kdae-panel`));async function ee(){try{await l.logout(),await s.replace({name:`login`})}catch(e){m.error(e instanceof Error?e.message:`退出登录失败`)}}function te(){l.clearSession(),s.replace({name:`login`}),m.warning(`登录会话已过期，请重新登录`)}function A(){v.value=window.innerWidth,!h.value&&window.innerWidth<1100&&(b.value=!0)}function M(){_.value?.querySelector(`.n-menu-item-content--selected a`)?.focus({preventScroll:!0})}k(h,()=>{g.value=!1});let N=j(null),F=j(!1);async function I(){try{N.value=await ue(`/api/v1/panel/update`)}catch{N.value=null}}function R(e){let t=e.detail;N.value&&t&&(N.value.status=t)}return T(()=>{window.addEventListener(`kdae-panel:auth-expired`,te),window.addEventListener(`kdae-panel:self-update-changed`,R),window.addEventListener(`resize`,A),I()}),le(()=>{window.removeEventListener(`kdae-panel:auth-expired`,te),window.removeEventListener(`kdae-panel:self-update-changed`,R),window.removeEventListener(`resize`,A)}),(t,n)=>{let r=tt(`RouterView`);return E(),d(q(li),{"has-sider":!q(h),class:`app-shell`},{default:Y(()=>[q(h)?f(``,!0):(E(),d(q(la),{key:0,class:`app-sidebar`,bordered:``,"collapse-mode":`width`,"collapsed-width":64,width:236,collapsed:b.value,"show-trigger":`bar`,onCollapse:n[0]||=e=>b.value=!0,onExpand:n[1]||=e=>b.value=!1},{default:Y(()=>[U(`div`,{class:W([`brand`,{compact:b.value}])},[n[8]||=U(`div`,{class:`brand-mark`},`K`,-1),b.value?f(``,!0):(E(),p(`div`,il,[...n[7]||=[U(`strong`,null,`kdae-panel`,-1),U(`span`,null,`零侵入管理面板`,-1)]]))],2),u(q(tc),{value:D.value,collapsed:b.value,"collapsed-width":64,"collapsed-icon-size":22,options:S},null,8,[`value`,`collapsed`])]),_:1},8,[`collapsed`])),u(q(dt),{show:g.value,"onUpdate:show":n[3]||=e=>g.value=e,placement:`left`,width:y.value,"auto-focus":!1,onAfterEnter:M},{default:Y(()=>[u(q(en),{class:`mobile-nav-drawer`,"native-scrollbar":!1,"body-content-style":`padding: 0;`},{footer:Y(()=>[U(`div`,al,[u(q(ti),{round:``,size:`small`},{default:Y(()=>[c(L(q(l).user?.username?.slice(0,1).toUpperCase()),1)]),_:1}),U(`div`,ol,[U(`strong`,null,L(q(l).user?.username),1),n[9]||=U(`span`,null,`管理员`,-1)]),u(q(o),{quaternary:``,circle:``,title:`退出登录`,"aria-label":`退出登录`,onClick:ee},{icon:Y(()=>[u(q(Z),null,{default:Y(()=>[u(q(lc))]),_:1})]),_:1})])]),default:Y(()=>[n[10]||=U(`div`,{class:`brand mobile-drawer-brand`},[U(`div`,{class:`brand-mark`},`K`),U(`div`,{class:`brand-copy`},[U(`strong`,null,`kdae-panel`),U(`span`,null,`零侵入管理面板`)])],-1),U(`div`,{ref_key:`mobileNavRef`,ref:_},[u(q(tc),{value:D.value,options:S,"onUpdate:value":n[2]||=e=>g.value=!1},null,8,[`value`])],512)]),_:1})]),_:1},8,[`show`,`width`]),u(q(li),{class:`app-main`},{default:Y(()=>[u(q(ta),{bordered:``,class:W([`app-header`,{"section-header":w.value}])},{default:Y(()=>[w.value?(E(),p(`div`,sl,[q(h)?(E(),d(q(o),{key:0,quaternary:``,circle:``,class:`mobile-nav-trigger`,title:`打开导航`,"aria-label":`打开导航`,onClick:n[4]||=e=>g.value=!0},{icon:Y(()=>[u(q(Z),null,{default:Y(()=>[u(q(dc))]),_:1})]),_:1})):f(``,!0),u(q(Z),{size:`17`},{default:Y(()=>[(E(),d(ae(w.value.icon)))]),_:1}),U(`strong`,null,L(w.value.label),1)])):(E(),p(`div`,cl,[q(h)?(E(),d(q(o),{key:0,quaternary:``,circle:``,class:`mobile-nav-trigger`,title:`打开导航`,"aria-label":`打开导航`,onClick:n[5]||=e=>g.value=!0},{icon:Y(()=>[u(q(Z),null,{default:Y(()=>[u(q(dc))]),_:1})]),_:1})):f(``,!0),U(`div`,ll,[u(q(an),{depth:`3`,class:`eyebrow`},{default:Y(()=>[...n[11]||=[c(`KDAE CONTROL PLANE`,-1)]]),_:1}),U(`h1`,null,L(O.value),1)])])),U(`div`,ul,[u(q(ti),{round:``,size:`small`},{default:Y(()=>[c(L(q(l).user?.username?.slice(0,1).toUpperCase()),1)]),_:1}),U(`div`,dl,[U(`strong`,null,L(q(l).user?.username),1),n[12]||=U(`span`,null,`管理员`,-1)]),u(q(o),{quaternary:``,circle:``,title:`退出登录`,onClick:ee},{icon:Y(()=>[u(q(Z),null,{default:Y(()=>[u(q(lc))]),_:1})]),_:1})]),w.value?(E(),p(`nav`,{key:2,class:`section-tabs`,"aria-label":`${w.value.label}子页面`},[(E(!0),p(a,null,e(w.value.tabs,e=>(E(),d(q(ne),{key:e.name,to:{name:e.name},class:W([`section-tab`,{active:q(i).name===e.name}])},{default:Y(()=>[c(L(e.label),1)]),_:2},1032,[`to`,`class`]))),128))],8,eu)):f(``,!0)]),_:1},8,[`class`]),u(q(ui),{class:W([`app-content`,{"section-content":w.value}]),"content-style":`padding: var(--page-padding);`},{default:Y(()=>[N.value?.check.updateAvailable&&!F.value?(E(),d(q(lt),{key:0,type:`info`,closable:``,class:`update-banner`,onClose:n[6]||=e=>F.value=!0},{default:Y(()=>[U(`div`,tu,[U(`span`,null,[n[13]||=c(` 面板有新版本 `,-1),U(`strong`,null,L(N.value.check.latest),1),c(`（当前 `+L(N.value.check.current)+`）。 `,1),N.value.status?.enabled&&N.value.status.updatable?(E(),p(a,{key:0},[c(`升级会替换面板二进制并重启自身，配置与账号数据都会保留。`)],64)):N.value.status&&!N.value.status.enabled?(E(),p(a,{key:1},[c(`可直接在这里启用一键升级，不需要 SSH。`)],64)):N.value.status?.problem?(E(),p(a,{key:2},[c(`当前无法一键升级：`+L(N.value.status.problem),1)],64)):(E(),p(a,{key:3},[c(`当前部署不支持一键升级，可重新执行一键部署命令。`)],64)),n[14]||=U(`a`,{href:`https://github.com/tuoro/kdae-panel/releases/latest`,target:`_blank`,rel:`noopener`},`查看发布说明`,-1)]),u(nr,{payload:N.value,label:`立即升级`},null,8,[`payload`])])]),_:1})):f(``,!0),u(r)]),_:1},8,[`class`])]),_:1})]),_:1},8,[`has-sider`])}}});export{nu as default};