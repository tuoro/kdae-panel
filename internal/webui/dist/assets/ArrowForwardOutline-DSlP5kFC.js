import{Ar as e,At as t,Br as n,Bt as r,Ct as i,D as a,Er as o,Hr as s,Jt as c,Kr as l,Lr as u,Nr as d,Ot as f,Sn as p,Sr as m,Tt as h,V as g,Xr as _,Xt as v,Y as y,Yt as b,Zr as x,ai as S,bt as C,cr as w,di as T,dr as E,fi as D,fr as O,gn as k,hi as A,ii as ee,jr as j,kn as M,kr as N,lr as P,mt as F,nn as I,qt as L,si as R,tn as z,vn as B,vr as V,vt as H,w as U,wn as W,wt as G,yn as K,zr as q,zt as J}from"./index-Dlxb3G16.js";import{r as Y}from"./Space-C0F-9s9P.js";import{n as X}from"./Icon-BG9bIZvo.js";var Z=[`onMouseenter`,`onMouseleave`,`onMousedown`],Q={key:1,role:`none`},te=u({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let r=T(!!e.show),i=T(null),a=n(v),o=0,s=``,u=null,d=T(!1),f=T(!1),p=N(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:g,mergedRtlRef:_}=W(e),C=t(`Drawer`,_,g),w=F,E=e=>{f.value=!0,o=p.value?e.clientY:e.clientX,s=document.body.style.cursor,document.body.style.cursor=p.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,P),document.body.addEventListener(`mouseleave`,w),document.body.addEventListener(`mouseup`,F)},D=()=>{u!==null&&(window.clearTimeout(u),u=null),f.value?d.value=!0:u=window.setTimeout(()=>{d.value=!0},300)},O=()=>{u!==null&&(window.clearTimeout(u),u=null),d.value=!1},{doUpdateHeight:k,doUpdateWidth:A}=a,j=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},M=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function P(t){if(f.value){if(p.value){let n=i.value?.offsetHeight||0,r=o-t.clientY;n+=e.placement===`bottom`?r:-r,n=M(n),k(n),o=t.clientY}else{let n=i.value?.offsetWidth||0,r=o-t.clientX;n+=e.placement===`right`?r:-r,n=j(n),A(n),o=t.clientX}}}function F(){f.value&&(o=0,f.value=!1,document.body.style.cursor=s,document.body.removeEventListener(`mousemove`,P),document.body.removeEventListener(`mouseup`,F),document.body.removeEventListener(`mouseleave`,w))}S(()=>{e.show&&(r.value=!0)}),ee(()=>e.show,e=>{e||F()}),l(()=>{F()});let I=N(()=>{let{show:t}=e,n=[[m,t]];return e.showMask||n.push([h,e.onClickoutside,void 0,{capture:!0}]),n});return y(N(()=>e.blockScroll&&r.value)),x(b,i),x(L,null),x(c,null),{bodyRef:i,rtlEnabled:C,mergedClsPrefix:a.mergedClsPrefixRef,isMounted:a.isMountedRef,mergedTheme:a.mergedThemeRef,displayed:r,transitionName:N(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:function(){r.value=!1,e.onAfterLeave?.()},bodyDirectives:I,handleMousedownResizeTrigger:E,handleMouseenterResizeTrigger:D,handleMouseleaveResizeTrigger:O,isDragging:f,isHoverOnResizeTrigger:d}},render(){let{$slots:e,mergedClsPrefix:t}=this;return this.displayDirective===`show`||this.displayed||this.show?R((_(),d(`div`,Q,[(_(),j(C,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(_(),j(V,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>R(q(`div`,s(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${t}-drawer`,this.rtlEnabled&&`${t}-drawer--rtl`,`${t}-drawer--${this.placement}-placement`,this.isDragging&&`${t}-drawer--unselectable`,this.nativeScrollbar&&`${t}-drawer--native-scrollbar`]}),[this.resizable?(_(),d(`div`,{key:2,class:k([`${t}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${t}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Z)):null,this.nativeScrollbar?(_(),d(`div`,{key:3,class:k([`${t}-drawer-content-wrapper`,this.contentClass]),style:A(this.contentStyle),role:`none`},[K(()=>e.default?.())],6)):(_(),j(H,s({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${t}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),B(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[m,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:ne,cubicBezierEaseOut:re}=p,{cubicBezierEaseIn:ie,cubicBezierEaseOut:ae}=p,{cubicBezierEaseIn:oe,cubicBezierEaseOut:se}=p,{cubicBezierEaseIn:$,cubicBezierEaseOut:ce}=p,le=w([P(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[w(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${oe}`}),w(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${se}`}),w(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),w(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),w(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),w(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[w(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ie}`}),w(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ae}`}),w(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),w(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),w(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),w(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[w(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${$}`}),w(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),w(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),w(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),w(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),w(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[w(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ne}`}),w(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${re}`}),w(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),w(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),w(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),w(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),O(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),O(`native-scrollbar`,[P(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),E(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[O(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),P(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),P(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[O(`native-scrollbar`,[P(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),P(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),P(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),P(`drawer-header`,`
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
 `)]),P(`drawer-footer`,`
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
 `)])]),w(`body`,[w(`>`,[P(`drawer-container`,`
 position: fixed;
 `)])]),P(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[w(`> *`,`
 pointer-events: all;
 `)]),P(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[O(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),f({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...z.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=u({name:`Drawer`,inheritAttrs:!1,props:de,setup(e){let{mergedClsPrefixRef:t,namespaceRef:n,inlineThemeDisabled:i}=W(e),o=r(),s=z(`Drawer`,`-drawer`,le,U,e,t),c=T(e.defaultWidth),l=T(e.defaultHeight),u=Y(D(e,`width`),c),d=Y(D(e,`height`),l),f=N(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:X(u.value)}),p=N(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:X(d.value)}),m=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&J(n,t),r&&J(r,t),c.value=t},h=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&J(n,t),r&&J(r,t),l.value=t},_=N(()=>[{width:f.value,height:p.value},e.drawerStyle||``]);function y(t){let{onMaskClick:n,maskClosable:r}=e;r&&S(!1),n&&n(t)}let b=a();function S(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&J(r,t),i&&J(i,t),n&&!t&&J(n,t)}x(v,{isMountedRef:o,mergedThemeRef:s,mergedClsPrefixRef:t,doUpdateShow:S,doUpdateHeight:h,doUpdateWidth:m});let C=N(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:c,footerPadding:l,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=s.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":c,"--n-body-padding":d,"--n-footer-padding":l,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),w=i?I(`drawer`,void 0,C,e):void 0;return{mergedClsPrefix:t,namespace:n,mergedBodyStyle:_,handleOutsideClick:function(e){y(e)},handleMaskClick:y,handleEsc:function(t){e.onEsc?.(),e.show&&e.closeOnEsc&&g(t)&&(b.value||S(!1))},mergedTheme:s,cssVars:i?void 0:C,themeClass:w?.themeClass,onRender:w?.onRender,isMounted:o}},render(){let{mergedClsPrefix:e}=this;return _(),j(i,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),R((_(),d(`div`,{class:k([`${e}-drawer-container`,this.namespace,this.themeClass]),style:A(this.cssVars),role:`none`},[this.showMask?(_(),j(V,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(_(),d(`div`,{key:1,"aria-hidden":!0,class:k([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):K(()=>null),(_(),j(te,s(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),B(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[G,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=u({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=n(v,null);e||M(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:t,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:c,bodyContentClass:l,bodyContentStyle:u,headerClass:f,headerStyle:p,footerClass:m,footerStyle:h,scrollbarProps:g,closable:v,$slots:y}=this;return _(),d(`div`,{role:`none`,class:k([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[y.header||t||v?(_(),d(`div`,{key:0,class:k([`${n}-drawer-header`,f]),style:A(p),role:`none`},[e(`div`,{class:k(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[y.header===void 0?(_(),d(o,{key:1},[K(()=>t)],64)):(_(),d(o,{key:0},[K(()=>y.header())],64))],2),K(()=>v&&(_(),j(F,{onClick:this.handleCloseClick,clsPrefix:n,class:k(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):K(()=>null),r?(_(),d(`div`,{key:2,class:k([`${n}-drawer-body`,a]),style:A(c),role:`none`},[e(`div`,{class:k([`${n}-drawer-body-content-wrapper`,l]),style:A(u),role:`none`},[K(()=>y.default?.())],6)],6)):(_(),j(H,s({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},g,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,l],contentStyle:u}),B(y),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),y.footer?(_(),d(`div`,{key:4,class:k([`${n}-drawer-footer`,m]),style:A(h),role:`none`},[K(()=>y.footer())],6)):K(()=>null)],2)}}),nt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rt=u({name:`ArrowForwardOutline`,render:function(t,n){return _(),d(`svg`,nt,n[0]||=[e(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M268 112l144 144l-144 144`},null,-1),e(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M392 256H100`},null,-1)])}});export{tt as n,et as r,rt as t};