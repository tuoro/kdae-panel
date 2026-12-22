import{$r as e,Ar as t,At as n,Br as r,Bt as i,Ct as a,D as o,Er as s,Jr as c,Jt as l,Nr as u,Ot as d,Qr as f,Rr as p,Sn as m,Sr as h,Tt as g,V as _,Vr as v,Wr as y,Xt as b,Y as x,Yt as S,bt as C,ci as w,cr as T,dr as E,fr as D,gi as O,gn as k,jr as A,kn as j,kr as M,lr as N,mi as P,mt as F,nn as I,qt as L,si as R,tn as z,ui as B,vn as V,vr as H,vt as U,w as W,wn as G,wt as K,yi as q,yn as J,zt as Y}from"./index-BkCXY-nH.js";import{a as X}from"./text-Delc6L4f.js";import{n as Z}from"./Icon-BlcHosbL.js";var Q=[`onMouseenter`,`onMouseleave`,`onMousedown`],$={key:1,role:`none`},ee=p({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(t){let r=P(!!t.show),i=P(null),a=v(b),o=0,s=``,u=null,d=P(!1),f=P(!1),p=M(()=>t.placement===`top`||t.placement===`bottom`),{mergedClsPrefixRef:m,mergedRtlRef:_}=G(t),y=n(`Drawer`,_,m),C=F,T=e=>{f.value=!0,o=p.value?e.clientY:e.clientX,s=document.body.style.cursor,document.body.style.cursor=p.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,N),document.body.addEventListener(`mouseleave`,C),document.body.addEventListener(`mouseup`,F)},E=()=>{u!==null&&(window.clearTimeout(u),u=null),f.value?d.value=!0:u=window.setTimeout(()=>{d.value=!0},300)},D=()=>{u!==null&&(window.clearTimeout(u),u=null),d.value=!1},{doUpdateHeight:O,doUpdateWidth:k}=a,A=e=>{let{maxWidth:n}=t;if(n&&e>n)return n;let{minWidth:r}=t;return r&&e<r?r:e},j=e=>{let{maxHeight:n}=t;if(n&&e>n)return n;let{minHeight:r}=t;return r&&e<r?r:e};function N(e){if(f.value){if(p.value){let n=i.value?.offsetHeight||0,r=o-e.clientY;n+=t.placement===`bottom`?r:-r,n=j(n),O(n),o=e.clientY}else{let n=i.value?.offsetWidth||0,r=o-e.clientX;n+=t.placement===`right`?r:-r,n=A(n),k(n),o=e.clientX}}}function F(){f.value&&(o=0,f.value=!1,document.body.style.cursor=s,document.body.removeEventListener(`mousemove`,N),document.body.removeEventListener(`mouseup`,F),document.body.removeEventListener(`mouseleave`,C))}w(()=>{t.show&&(r.value=!0)}),R(()=>t.show,e=>{e||F()}),c(()=>{F()});let I=M(()=>{let{show:e}=t,n=[[h,e]];return t.showMask||n.push([g,t.onClickoutside,void 0,{capture:!0}]),n});return x(M(()=>t.blockScroll&&r.value)),e(S,i),e(L,null),e(l,null),{bodyRef:i,rtlEnabled:y,mergedClsPrefix:a.mergedClsPrefixRef,isMounted:a.isMountedRef,mergedTheme:a.mergedThemeRef,displayed:r,transitionName:M(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[t.placement]),handleAfterLeave:function(){r.value=!1,t.onAfterLeave?.()},bodyDirectives:I,handleMousedownResizeTrigger:T,handleMouseenterResizeTrigger:E,handleMouseleaveResizeTrigger:D,isDragging:f,isHoverOnResizeTrigger:d}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?B((f(),u(`div`,$,[(f(),A(C,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(f(),A(H,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>B(r(`div`,y(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?(f(),u(`div`,{key:2,class:k([`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Q)):null,this.nativeScrollbar?(f(),u(`div`,{key:3,class:k([`${t}-drawer-content-wrapper`,this.contentClass]),style:q(this.contentStyle),role:`none`},[J(()=>e.default?.())],6)):(f(),A(U,y({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),V(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[h,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:te,cubicBezierEaseOut:ne}=m,{cubicBezierEaseIn:re,cubicBezierEaseOut:ie}=m,{cubicBezierEaseIn:ae,cubicBezierEaseOut:oe}=m,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=m,le=T([N(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ae}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${oe}`}),T(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${re}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ie}`}),T(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),T(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${te}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ne}`}),T(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),D(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),D(`native-scrollbar`,[N(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),E(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[D(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),N(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),N(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[D(`native-scrollbar`,[N(`drawer-body-content-wrapper`,`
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
 `,[E(`main`,`
 flex: 1;
 `),E(`close`,`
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
 `)]),D(`right-placement`,`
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
 `)]),D(`left-placement`,`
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
 `)]),D(`top-placement`,`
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
 `)]),D(`bottom-placement`,`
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
 `)])]),T(`body`,[T(`>`,[N(`drawer-container`,`
 position: fixed;
 `)])]),N(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[T(`> *`,`
 pointer-events: all;
 `)]),N(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[D(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),d({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...z.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=p({name:`Drawer`,inheritAttrs:!1,props:de,setup(t){let{mergedClsPrefixRef:n,namespaceRef:r,inlineThemeDisabled:a}=G(t),s=i(),c=z(`Drawer`,`-drawer`,le,W,t,n),l=P(t.defaultWidth),u=P(t.defaultHeight),d=X(O(t,`width`),l),f=X(O(t,`height`),u),p=M(()=>{let{placement:e}=t;return e===`top`||e===`bottom`?``:Z(d.value)}),m=M(()=>{let{placement:e}=t;return e===`left`||e===`right`?``:Z(f.value)}),h=e=>{let{onUpdateWidth:n,"onUpdate:width":r}=t;n&&Y(n,e),r&&Y(r,e),l.value=e},g=e=>{let{onUpdateHeight:n,"onUpdate:width":r}=t;n&&Y(n,e),r&&Y(r,e),u.value=e},v=M(()=>[{width:p.value,height:m.value},t.drawerStyle||``]);function y(e){let{onMaskClick:n,maskClosable:r}=t;r&&S(!1),n&&n(e)}let x=o();function S(e){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=t;r&&Y(r,e),i&&Y(i,e),n&&!e&&Y(n,e)}e(b,{isMountedRef:s,mergedThemeRef:c,mergedClsPrefixRef:n,doUpdateShow:S,doUpdateHeight:g,doUpdateWidth:h});let C=M(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=c.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),w=a?I(`drawer`,void 0,C,t):void 0;return{mergedClsPrefix:n,namespace:r,mergedBodyStyle:v,handleOutsideClick:function(e){y(e)},handleMaskClick:y,handleEsc:function(e){t.onEsc?.(),t.show&&t.closeOnEsc&&_(e)&&(x.value||S(!1))},mergedTheme:c,cssVars:a?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender,isMounted:s}},render(){let{mergedClsPrefix:e}=this;return f(),A(a,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),B((f(),u(`div`,{class:k([`${e}-drawer-container`,this.namespace,this.themeClass]),style:q(this.cssVars),role:`none`},[this.showMask?(f(),A(H,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(f(),u(`div`,{key:1,"aria-hidden":!0,class:k([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):J(()=>null),(f(),A(ee,y(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),V(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[K,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=p({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=v(b,null);e||j(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:o,bodyContentClass:c,bodyContentStyle:l,headerClass:d,headerStyle:p,footerClass:m,footerStyle:h,scrollbarProps:g,closable:_,$slots:v}=this;return f(),u(`div`,{role:`none`,class:k([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[v.header||e||_?(f(),u(`div`,{key:0,class:k([`${n}-drawer-header`,d]),style:q(p),role:`none`},[t(`div`,{class:k(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[v.header===void 0?(f(),u(s,{key:1},[J(()=>e)],64)):(f(),u(s,{key:0},[J(()=>v.header())],64))],2),J(()=>_&&(f(),A(F,{onClick:this.handleCloseClick,clsPrefix:n,class:k(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):J(()=>null),r?(f(),u(`div`,{key:2,class:k([`${n}-drawer-body`,a]),style:q(o),role:`none`},[t(`div`,{class:k([`${n}-drawer-body-content-wrapper`,c]),style:q(l),role:`none`},[J(()=>v.default?.())],6)],6)):(f(),A(U,y({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},g,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,c],contentStyle:l}),V(v),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),v.footer?(f(),u(`div`,{key:4,class:k([`${n}-drawer-footer`,m]),style:q(h),role:`none`},[J(()=>v.footer())],6)):J(()=>null)],2)}}),nt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rt=p({name:`ArrowForwardOutline`,render:function(e,n){return f(),u(`svg`,nt,n[0]||=[t(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M268 112l144 144l-144 144`},null,-1),t(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M392 256H100`},null,-1)])}});export{tt as n,et as r,rt as t};