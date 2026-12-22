import{An as e,Ar as t,At as n,Bt as r,Cn as i,Ct as a,Dt as o,Gr as s,Ir as c,Jt as l,K as u,Mr as d,Or as f,R as p,Rr as m,St as h,Tn as g,Tr as _,Vr as v,Xr as y,Xt as b,Yr as x,Yt as S,_n as C,_t as w,bn as T,fr as E,ii as D,kr as O,li as k,lr as A,nn as j,oi as M,pi as N,pr as P,pt as F,qt as I,ri as L,tn as R,ui as z,ur as B,w as V,wt as H,x as U,xr as W,yn as G,yr as K,yt as q,zr as J,zt as Y}from"./index-D2f9hzQb.js";import{t as X}from"./use-merged-state-c2TUz17c.js";import{r as Z}from"./text-QY1mH24n.js";var Q=[`onMouseenter`,`onMouseleave`,`onMousedown`],$={key:1,role:`none`},ee=c({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=k(!!e.show),r=k(null),i=J(b),a=0,o=``,c=null,d=k(!1),p=k(!1),m=f(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:_}=g(e),v=n(`Drawer`,_,h),x=N,C=e=>{p.value=!0,a=m.value?e.clientY:e.clientX,o=document.body.style.cursor,document.body.style.cursor=m.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,M),document.body.addEventListener(`mouseleave`,x),document.body.addEventListener(`mouseup`,N)},w=()=>{c!==null&&(window.clearTimeout(c),c=null),p.value?d.value=!0:c=window.setTimeout(()=>{d.value=!0},300)},T=()=>{c!==null&&(window.clearTimeout(c),c=null),d.value=!1},{doUpdateHeight:E,doUpdateWidth:O}=i,A=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},j=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function M(t){if(p.value){if(m.value){let n=r.value?.offsetHeight||0,i=a-t.clientY;n+=e.placement===`bottom`?i:-i,n=j(n),E(n),a=t.clientY}else{let n=r.value?.offsetWidth||0,i=a-t.clientX;n+=e.placement===`right`?i:-i,n=A(n),O(n),a=t.clientX}}}function N(){p.value&&(a=0,p.value=!1,document.body.style.cursor=o,document.body.removeEventListener(`mousemove`,M),document.body.removeEventListener(`mouseup`,N),document.body.removeEventListener(`mouseleave`,x))}D(()=>{e.show&&(t.value=!0)}),L(()=>e.show,e=>{e||N()}),s(()=>{N()});let P=f(()=>{let{show:t}=e,n=[[W,t]];return e.showMask||n.push([H,e.onClickoutside,void 0,{capture:!0}]),n});return u(f(()=>e.blockScroll&&t.value)),y(S,r),y(I,null),y(l,null),{bodyRef:r,rtlEnabled:v,mergedClsPrefix:i.mergedClsPrefixRef,isMounted:i.isMountedRef,mergedTheme:i.mergedThemeRef,displayed:t,transitionName:f(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:function(){t.value=!1,e.onAfterLeave?.()},bodyDirectives:P,handleMousedownResizeTrigger:C,handleMouseenterResizeTrigger:w,handleMouseleaveResizeTrigger:T,isDragging:p,isHoverOnResizeTrigger:d}},render(){let{$slots:e,mergedClsPrefix:n}=this;return this.displayDirective===`show`||this.displayed||this.show?M((x(),d(`div`,$,[(x(),t(q,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(x(),t(K,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>M(m(`div`,v(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${n}-drawer`,this.rtlEnabled&&`${n}-drawer--rtl`,`${n}-drawer--${this.placement}-placement`,this.isDragging&&`${n}-drawer--unselectable`,this.nativeScrollbar&&`${n}-drawer--native-scrollbar`]}),[this.resizable?(x(),d(`div`,{key:2,class:C([`${n}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${n}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Q)):null,this.nativeScrollbar?(x(),d(`div`,{key:3,class:C([`${n}-drawer-content-wrapper`,this.contentClass]),style:N(this.contentStyle),role:`none`},[T(()=>e.default?.())],6)):(x(),t(w,v({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${n}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),G(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[W,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:te,cubicBezierEaseOut:ne}=i,{cubicBezierEaseIn:re,cubicBezierEaseOut:ie}=i,{cubicBezierEaseIn:ae,cubicBezierEaseOut:oe}=i,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=i,le=A([B(`drawer`,`
 word-break: break-word;
 line-height: var(--n-line-height);
 position: absolute;
 pointer-events: all;
 box-shadow: var(--n-box-shadow);
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 background-color: var(--n-color);
 color: var(--n-text-color);
 box-sizing: border-box;
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ae}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${oe}`}),A(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${re}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ie}`}),A(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),A(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[A(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${te}`}),A(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ne}`}),A(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),A(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),A(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),A(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),P(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),P(`native-scrollbar`,[B(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),E(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[P(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),B(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),B(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[P(`native-scrollbar`,[B(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),B(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),B(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),B(`drawer-header`,`
 font-weight: var(--n-title-font-weight);
 line-height: 1;
 font-size: var(--n-title-font-size);
 color: var(--n-title-text-color);
 padding: var(--n-header-padding);
 transition: border .3s var(--n-bezier);
 border-bottom: 1px solid var(--n-divider-color);
 border-bottom: var(--n-header-border-bottom);
 display: flex;
 justify-content: space-between;
 align-items: center;
 `,[E(`main`,`
 flex: 1;
 `),E(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),B(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),P(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[E(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),P(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[E(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),P(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[E(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),P(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[E(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),A(`body`,[A(`>`,[B(`drawer-container`,`
 position: fixed;
 `)])]),B(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[A(`> *`,`
 pointer-events: all;
 `)]),B(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[P(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),o({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...R.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=c({name:`Drawer`,inheritAttrs:!1,props:de,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:i}=g(e),a=r(),o=R(`Drawer`,`-drawer`,le,U,e,t),s=k(e.defaultWidth),c=k(e.defaultHeight),l=X(z(e,`width`),s),u=X(z(e,`height`),c),d=f(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:Z(l.value)}),m=f(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:Z(u.value)}),h=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&Y(n,t),r&&Y(r,t),s.value=t},_=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&Y(n,t),r&&Y(r,t),c.value=t},v=f(()=>[{width:d.value,height:m.value},e.drawerStyle||``]);function x(t){let{onMaskClick:n,maskClosable:r}=e;r&&C(!1),n&&n(t)}let S=V();function C(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&Y(r,t),i&&Y(i,t),n&&!t&&Y(n,t)}y(b,{isMountedRef:a,mergedThemeRef:o,mergedClsPrefixRef:t,doUpdateShow:C,doUpdateHeight:_,doUpdateWidth:h});let w=f(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:s,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=o.value;return{"--n-line-height":s,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),T=i?j(`drawer`,void 0,w,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:v,handleOutsideClick:function(e){x(e)},handleMaskClick:x,handleEsc:function(t){e.onEsc?.(),e.show&&e.closeOnEsc&&p(t)&&(S.value||C(!1))},mergedTheme:o,cssVars:i?void 0:w,themeClass:T?.themeClass,onRender:T?.onRender,isMounted:a}},render(){let{mergedClsPrefix:e}=this;return x(),t(h,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),M((x(),d(`div`,{class:C([`${e}-drawer-container`,this.namespace,this.themeClass]),style:N(this.cssVars),role:`none`},[this.showMask?(x(),t(K,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(x(),d(`div`,{key:1,"aria-hidden":!0,class:C([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):T(()=>null),(x(),t(ee,v(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),G(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[a,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=c({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let t=J(b,null);t||e(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:n}=t;return{handleCloseClick:function(){n(!1)},mergedTheme:t.mergedThemeRef,mergedClsPrefix:t.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:o,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:u,footerClass:f,footerStyle:p,scrollbarProps:m,closable:h,$slots:g}=this;return x(),d(`div`,{role:`none`,class:C([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[g.header||e||h?(x(),d(`div`,{key:0,class:C([`${n}-drawer-header`,l]),style:N(u),role:`none`},[O(`div`,{class:C(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[g.header===void 0?(x(),d(_,{key:1},[T(()=>e)],64)):(x(),d(_,{key:0},[T(()=>g.header())],64))],2),T(()=>h&&(x(),t(F,{onClick:this.handleCloseClick,clsPrefix:n,class:C(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):T(()=>null),r?(x(),d(`div`,{key:2,class:C([`${n}-drawer-body`,a]),style:N(o),role:`none`},[O(`div`,{class:C([`${n}-drawer-body-content-wrapper`,s]),style:N(c),role:`none`},[T(()=>g.default?.())],6)],6)):(x(),t(w,v({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},m,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,s],contentStyle:c}),G(g),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),g.footer?(x(),d(`div`,{key:4,class:C([`${n}-drawer-footer`,f]),style:N(p),role:`none`},[T(()=>g.footer())],6)):T(()=>null)],2)}});export{et as n,tt as t};