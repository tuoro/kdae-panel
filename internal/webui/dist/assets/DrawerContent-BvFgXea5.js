import{Ar as e,B as t,Br as n,C as r,Cr as i,Dn as a,Dr as o,E as s,Et as c,Ht as l,J as u,Mn as d,Mr as f,Mt as p,Pr as m,Qr as h,Qt as g,Rr as _,Sn as v,Tn as y,Tt as b,Ur as x,Vr as S,Vt as C,Xt as w,Yt as T,Zr as E,Zt as D,ai as O,ci as k,di as A,dr as j,fi as M,fr as N,hi as P,hr as F,ht as I,in as L,jr as R,kt as z,mr as B,oi as V,qr as H,rn as U,wt as W,xn as G,xr as K,xt as q,yn as J,yt as Y}from"./index-6tnULBUj.js";import{t as X}from"./use-merged-state-5lhVmT7a.js";import{r as Z}from"./text-BMnJVtRE.js";var Q=[`onMouseenter`,`onMouseleave`,`onMousedown`],$={key:1,role:`none`},ee=_({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(t){let n=A(!!t.show),r=A(null),o=S(g),s=0,l=``,d=null,f=A(!1),m=A(!1),_=e(()=>t.placement===`top`||t.placement===`bottom`),{mergedClsPrefixRef:v,mergedRtlRef:y}=a(t),b=p(`Drawer`,y,v),x=I,C=e=>{m.value=!0,s=_.value?e.clientY:e.clientX,l=document.body.style.cursor,document.body.style.cursor=_.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,F),document.body.addEventListener(`mouseleave`,x),document.body.addEventListener(`mouseup`,I)},E=()=>{d!==null&&(window.clearTimeout(d),d=null),m.value?f.value=!0:d=window.setTimeout(()=>{f.value=!0},300)},k=()=>{d!==null&&(window.clearTimeout(d),d=null),f.value=!1},{doUpdateHeight:j,doUpdateWidth:M}=o,N=e=>{let{maxWidth:n}=t;if(n&&e>n)return n;let{minWidth:r}=t;return r&&e<r?r:e},P=e=>{let{maxHeight:n}=t;if(n&&e>n)return n;let{minHeight:r}=t;return r&&e<r?r:e};function F(e){if(m.value){if(_.value){let n=r.value?.offsetHeight||0,i=s-e.clientY;n+=t.placement===`bottom`?i:-i,n=P(n),j(n),s=e.clientY}else{let n=r.value?.offsetWidth||0,i=s-e.clientX;n+=t.placement===`right`?i:-i,n=N(n),M(n),s=e.clientX}}}function I(){m.value&&(s=0,m.value=!1,document.body.style.cursor=l,document.body.removeEventListener(`mousemove`,F),document.body.removeEventListener(`mouseup`,I),document.body.removeEventListener(`mouseleave`,x))}V(()=>{t.show&&(n.value=!0)}),O(()=>t.show,e=>{e||I()}),H(()=>{I()});let L=e(()=>{let{show:e}=t,n=[[i,e]];return t.showMask||n.push([c,t.onClickoutside,void 0,{capture:!0}]),n});return u(e(()=>t.blockScroll&&n.value)),h(D,r),h(T,null),h(w,null),{bodyRef:r,rtlEnabled:b,mergedClsPrefix:o.mergedClsPrefixRef,isMounted:o.isMountedRef,mergedTheme:o.mergedThemeRef,displayed:n,transitionName:e(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[t.placement]),handleAfterLeave:function(){n.value=!1,t.onAfterLeave?.()},bodyDirectives:L,handleMousedownResizeTrigger:C,handleMouseenterResizeTrigger:E,handleMouseleaveResizeTrigger:k,isDragging:m,isHoverOnResizeTrigger:f}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?k((E(),m(`div`,$,[(E(),f(q,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(E(),f(K,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>k(n(`div`,x(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?(E(),m(`div`,{key:2,class:J([`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Q)):null,this.nativeScrollbar?(E(),m(`div`,{key:3,class:J([`${t}-drawer-content-wrapper`,this.contentClass]),style:P(this.contentStyle),role:`none`},[v(()=>e.default?.())],6)):(E(),f(Y,x({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),G(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[i,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:te,cubicBezierEaseOut:ne}=y,{cubicBezierEaseIn:re,cubicBezierEaseOut:ie}=y,{cubicBezierEaseIn:ae,cubicBezierEaseOut:oe}=y,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=y,le=j([N(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[j(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ae}`}),j(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${oe}`}),j(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),j(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),j(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),j(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[j(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${re}`}),j(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ie}`}),j(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),j(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),j(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),j(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[j(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),j(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),j(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),j(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),j(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),j(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[j(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${te}`}),j(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ne}`}),j(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),j(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),j(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),j(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),F(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),F(`native-scrollbar`,[N(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),B(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[F(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),N(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),N(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[F(`native-scrollbar`,[N(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),N(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),N(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),N(`drawer-header`,`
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
 `,[B(`main`,`
 flex: 1;
 `),B(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),N(`drawer-footer`,`
 display: flex;
 justify-content: flex-end;
 border-top: var(--n-footer-border-top);
 transition: border .3s var(--n-bezier);
 padding: var(--n-footer-padding);
 `)]),F(`right-placement`,`
 top: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-bottom-left-radius: var(--n-border-radius);
 `,[B(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 left: 0;
 transform: translateX(-1.5px);
 cursor: ew-resize;
 `)]),F(`left-placement`,`
 top: 0;
 bottom: 0;
 left: 0;
 border-top-right-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[B(`resize-trigger`,`
 width: 3px;
 height: 100%;
 top: 0;
 right: 0;
 transform: translateX(1.5px);
 cursor: ew-resize;
 `)]),F(`top-placement`,`
 top: 0;
 left: 0;
 right: 0;
 border-bottom-left-radius: var(--n-border-radius);
 border-bottom-right-radius: var(--n-border-radius);
 `,[B(`resize-trigger`,`
 width: 100%;
 height: 3px;
 bottom: 0;
 left: 0;
 transform: translateY(1.5px);
 cursor: ns-resize;
 `)]),F(`bottom-placement`,`
 left: 0;
 bottom: 0;
 right: 0;
 border-top-left-radius: var(--n-border-radius);
 border-top-right-radius: var(--n-border-radius);
 `,[B(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),j(`body`,[j(`>`,[N(`drawer-container`,`
 position: fixed;
 `)])]),N(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[j(`> *`,`
 pointer-events: all;
 `)]),N(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[F(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),z({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...U.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=_({name:`Drawer`,inheritAttrs:!1,props:de,setup(n){let{mergedClsPrefixRef:i,namespaceRef:o,inlineThemeDisabled:c}=a(n),u=l(),d=U(`Drawer`,`-drawer`,le,r,n,i),f=A(n.defaultWidth),p=A(n.defaultHeight),m=X(M(n,`width`),f),_=X(M(n,`height`),p),v=e(()=>{let{placement:e}=n;return e===`top`||e===`bottom`?``:Z(m.value)}),y=e(()=>{let{placement:e}=n;return e===`left`||e===`right`?``:Z(_.value)}),b=e=>{let{onUpdateWidth:t,"onUpdate:width":r}=n;t&&C(t,e),r&&C(r,e),f.value=e},x=e=>{let{onUpdateHeight:t,"onUpdate:width":r}=n;t&&C(t,e),r&&C(r,e),p.value=e},S=e(()=>[{width:v.value,height:y.value},n.drawerStyle||``]);function w(e){let{onMaskClick:t,maskClosable:r}=n;r&&E(!1),t&&t(e)}let T=s();function E(e){let{onHide:t,onUpdateShow:r,"onUpdate:show":i}=n;r&&C(r,e),i&&C(i,e),t&&!e&&C(t,e)}h(g,{isMountedRef:u,mergedThemeRef:d,mergedClsPrefixRef:i,doUpdateShow:E,doUpdateHeight:x,doUpdateWidth:b});let D=e(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:c,borderRadius:l,bodyPadding:u,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=d.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":l,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":u,"--n-footer-padding":c,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),O=c?L(`drawer`,void 0,D,n):void 0;return{mergedClsPrefix:i,namespace:o,mergedBodyStyle:S,handleOutsideClick:function(e){w(e)},handleMaskClick:w,handleEsc:function(e){n.onEsc?.(),n.show&&n.closeOnEsc&&t(e)&&(T.value||E(!1))},mergedTheme:d,cssVars:c?void 0:D,themeClass:O?.themeClass,onRender:O?.onRender,isMounted:u}},render(){let{mergedClsPrefix:e}=this;return E(),f(W,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),k((E(),m(`div`,{class:J([`${e}-drawer-container`,this.namespace,this.themeClass]),style:P(this.cssVars),role:`none`},[this.showMask?(E(),f(K,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(E(),m(`div`,{key:1,"aria-hidden":!0,class:J([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):v(()=>null),(E(),f(ee,x(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),G(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[b,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=_({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=S(g,null);e||d(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:t,nativeScrollbar:n,mergedTheme:r,bodyClass:i,bodyStyle:a,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:u,footerClass:d,footerStyle:p,scrollbarProps:h,closable:g,$slots:_}=this;return E(),m(`div`,{role:`none`,class:J([`${t}-drawer-content`,n&&`${t}-drawer-content--native-scrollbar`])},[_.header||e||g?(E(),m(`div`,{key:0,class:J([`${t}-drawer-header`,l]),style:P(u),role:`none`},[R(`div`,{class:J(`${t}-drawer-header__main`),role:`heading`,"aria-level":`1`},[_.header===void 0?(E(),m(o,{key:1},[v(()=>e)],64)):(E(),m(o,{key:0},[v(()=>_.header())],64))],2),v(()=>g&&(E(),f(I,{onClick:this.handleCloseClick,clsPrefix:t,class:J(`${t}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):v(()=>null),n?(E(),m(`div`,{key:2,class:J([`${t}-drawer-body`,i]),style:P(a),role:`none`},[R(`div`,{class:J([`${t}-drawer-body-content-wrapper`,s]),style:P(c),role:`none`},[v(()=>_.default?.())],6)],6)):(E(),f(Y,x({key:3,themeOverrides:r.peerOverrides.Scrollbar,theme:r.peers.Scrollbar},h,{class:`${t}-drawer-body`,contentClass:[`${t}-drawer-body-content-wrapper`,s],contentStyle:c}),G(_),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),_.footer?(E(),m(`div`,{key:4,class:J([`${t}-drawer-footer`,d]),style:P(p),role:`none`},[v(()=>_.footer())],6)):v(()=>null)],2)}});export{et as n,tt as t};