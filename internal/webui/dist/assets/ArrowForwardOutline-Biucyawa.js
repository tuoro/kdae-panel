import{Ar as e,At as t,Br as n,Bt as r,Ct as i,D as a,Er as o,Jt as s,Lr as c,Nr as l,Ot as u,Qr as d,Sn as f,Sr as p,Tt as m,Ur as h,V as g,Xt as _,Y as v,Yt as y,Zr as b,_i as x,ai as S,bt as C,ci as w,cr as T,dr as E,fi as D,fr as O,gn as k,jr as A,kn as j,kr as M,lr as N,mi as P,mt as F,nn as ee,oi as I,qr as L,qt as R,tn as z,vn as B,vr as V,vt as H,w as U,wn as W,wt as G,yn as K,zr as q,zt as J}from"./index-VZRT3hLq.js";import{r as Y}from"./Space-DcPs63K6.js";import{n as X}from"./Icon-B0yONopq.js";var Z=[`onMouseenter`,`onMouseleave`,`onMousedown`],Q={key:1,role:`none`},te=c({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let r=D(!!e.show),i=D(null),a=n(_),o=0,c=``,l=null,u=D(!1),f=D(!1),h=M(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:g,mergedRtlRef:b}=W(e),x=t(`Drawer`,b,g),C=P,w=e=>{f.value=!0,o=h.value?e.clientY:e.clientX,c=document.body.style.cursor,document.body.style.cursor=h.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,N),document.body.addEventListener(`mouseleave`,C),document.body.addEventListener(`mouseup`,P)},T=()=>{l!==null&&(window.clearTimeout(l),l=null),f.value?u.value=!0:l=window.setTimeout(()=>{u.value=!0},300)},E=()=>{l!==null&&(window.clearTimeout(l),l=null),u.value=!1},{doUpdateHeight:O,doUpdateWidth:k}=a,A=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},j=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function N(t){if(f.value){if(h.value){let n=i.value?.offsetHeight||0,r=o-t.clientY;n+=e.placement===`bottom`?r:-r,n=j(n),O(n),o=t.clientY}else{let n=i.value?.offsetWidth||0,r=o-t.clientX;n+=e.placement===`right`?r:-r,n=A(n),k(n),o=t.clientX}}}function P(){f.value&&(o=0,f.value=!1,document.body.style.cursor=c,document.body.removeEventListener(`mousemove`,N),document.body.removeEventListener(`mouseup`,P),document.body.removeEventListener(`mouseleave`,C))}I(()=>{e.show&&(r.value=!0)}),S(()=>e.show,e=>{e||P()}),L(()=>{P()});let F=M(()=>{let{show:t}=e,n=[[p,t]];return e.showMask||n.push([m,e.onClickoutside,void 0,{capture:!0}]),n});return v(M(()=>e.blockScroll&&r.value)),d(y,i),d(R,null),d(s,null),{bodyRef:i,rtlEnabled:x,mergedClsPrefix:a.mergedClsPrefixRef,isMounted:a.isMountedRef,mergedTheme:a.mergedThemeRef,displayed:r,transitionName:M(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:function(){r.value=!1,e.onAfterLeave?.()},bodyDirectives:F,handleMousedownResizeTrigger:w,handleMouseenterResizeTrigger:T,handleMouseleaveResizeTrigger:E,isDragging:f,isHoverOnResizeTrigger:u}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?w((b(),l(`div`,Q,[(b(),A(C,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(b(),A(V,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>w(q(`div`,h(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?(b(),l(`div`,{key:2,class:k([`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Z)):null,this.nativeScrollbar?(b(),l(`div`,{key:3,class:k([`${t}-drawer-content-wrapper`,this.contentClass]),style:x(this.contentStyle),role:`none`},[K(()=>e.default?.())],6)):(b(),A(H,h({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),B(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[p,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:ne,cubicBezierEaseOut:re}=f,{cubicBezierEaseIn:ie,cubicBezierEaseOut:ae}=f,{cubicBezierEaseIn:oe,cubicBezierEaseOut:$}=f,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=f,le=T([N(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${oe}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${$}`}),T(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ie}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ae}`}),T(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),T(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[T(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ne}`}),T(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${re}`}),T(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),T(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),T(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),T(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),O(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),O(`native-scrollbar`,[N(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),E(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[O(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),N(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),N(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[O(`native-scrollbar`,[N(`drawer-body-content-wrapper`,`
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
 `)]),O(`right-placement`,`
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
 `)]),O(`left-placement`,`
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
 `)]),O(`top-placement`,`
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
 `)]),O(`bottom-placement`,`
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
 `,[O(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),u({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...z.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=c({name:`Drawer`,inheritAttrs:!1,props:de,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:i}=W(e),o=r(),s=z(`Drawer`,`-drawer`,le,U,e,t),c=D(e.defaultWidth),l=D(e.defaultHeight),u=Y(P(e,`width`),c),f=Y(P(e,`height`),l),p=M(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:X(u.value)}),m=M(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:X(f.value)}),h=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&J(n,t),r&&J(r,t),c.value=t},v=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&J(n,t),r&&J(r,t),l.value=t},y=M(()=>[{width:p.value,height:m.value},e.drawerStyle||``]);function b(t){let{onMaskClick:n,maskClosable:r}=e;r&&S(!1),n&&n(t)}let x=a();function S(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&J(r,t),i&&J(i,t),n&&!t&&J(n,t)}d(_,{isMountedRef:o,mergedThemeRef:s,mergedClsPrefixRef:t,doUpdateShow:S,doUpdateHeight:v,doUpdateWidth:h});let C=M(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=s.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),w=i?ee(`drawer`,void 0,C,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:y,handleOutsideClick:function(e){b(e)},handleMaskClick:b,handleEsc:function(t){e.onEsc?.(),e.show&&e.closeOnEsc&&g(t)&&(x.value||S(!1))},mergedTheme:s,cssVars:i?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender,isMounted:o}},render(){let{mergedClsPrefix:e}=this;return b(),A(i,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),w((b(),l(`div`,{class:k([`${e}-drawer-container`,this.namespace,this.themeClass]),style:x(this.cssVars),role:`none`},[this.showMask?(b(),A(V,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(b(),l(`div`,{key:1,"aria-hidden":!0,class:k([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):K(()=>null),(b(),A(te,h(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),B(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[G,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=c({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=n(_,null);e||j(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:t,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:s,bodyContentClass:c,bodyContentStyle:u,headerClass:d,headerStyle:f,footerClass:p,footerStyle:m,scrollbarProps:g,closable:_,$slots:v}=this;return b(),l(`div`,{role:`none`,class:k([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[v.header||t||_?(b(),l(`div`,{key:0,class:k([`${n}-drawer-header`,d]),style:x(f),role:`none`},[e(`div`,{class:k(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[v.header===void 0?(b(),l(o,{key:1},[K(()=>t)],64)):(b(),l(o,{key:0},[K(()=>v.header())],64))],2),K(()=>_&&(b(),A(F,{onClick:this.handleCloseClick,clsPrefix:n,class:k(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):K(()=>null),r?(b(),l(`div`,{key:2,class:k([`${n}-drawer-body`,a]),style:x(s),role:`none`},[e(`div`,{class:k([`${n}-drawer-body-content-wrapper`,c]),style:x(u),role:`none`},[K(()=>v.default?.())],6)],6)):(b(),A(H,h({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},g,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,c],contentStyle:u}),B(v),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),v.footer?(b(),l(`div`,{key:4,class:k([`${n}-drawer-footer`,p]),style:x(m),role:`none`},[K(()=>v.footer())],6)):K(()=>null)],2)}}),nt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rt=c({name:`ArrowForwardOutline`,render:function(t,n){return b(),l(`svg`,nt,n[0]||=[e(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M268 112l144 144l-144 144`},null,-1),e(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M392 256H100`},null,-1)])}});export{tt as n,et as r,rt as t};