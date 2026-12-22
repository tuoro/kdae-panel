import{Ar as e,B as t,C as n,Cn as r,Ct as i,Dt as a,E as o,Gr as s,Ir as c,J as l,Jt as u,Kt as d,Mr as f,On as p,Or as m,Rr as h,Rt as g,St as _,Tr as v,Vr as y,Xr as b,Yr as x,Yt as S,_n as C,_r as w,_t as T,cr as E,dr as D,en as O,hn as k,ii as A,kr as j,kt as M,li as N,oi as P,pi as F,pt as I,qt as ee,ri as L,sr as R,tn as z,ui as B,ur as V,vn as H,wt as U,xn as W,xr as G,yt as K,zr as q,zt as J}from"./index-CJVBoRHA.js";import{o as Y}from"./Space-wJiWkO6P.js";import{r as X}from"./use-message-JNtDC4mx.js";var Z=[`onMouseenter`,`onMouseleave`,`onMousedown`],Q={key:1,role:`none`},te=c({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=N(!!e.show),n=N(null),i=q(S),a=0,o=``,c=null,f=N(!1),p=N(!1),h=m(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:g,mergedRtlRef:_}=r(e),v=M(`Drawer`,_,g),y=j,x=e=>{p.value=!0,a=h.value?e.clientY:e.clientX,o=document.body.style.cursor,document.body.style.cursor=h.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,k),document.body.addEventListener(`mouseleave`,y),document.body.addEventListener(`mouseup`,j)},C=()=>{c!==null&&(window.clearTimeout(c),c=null),p.value?f.value=!0:c=window.setTimeout(()=>{f.value=!0},300)},w=()=>{c!==null&&(window.clearTimeout(c),c=null),f.value=!1},{doUpdateHeight:T,doUpdateWidth:E}=i,D=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},O=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function k(t){if(p.value){if(h.value){let r=n.value?.offsetHeight||0,i=a-t.clientY;r+=e.placement===`bottom`?i:-i,r=O(r),T(r),a=t.clientY}else{let r=n.value?.offsetWidth||0,i=a-t.clientX;r+=e.placement===`right`?i:-i,r=D(r),E(r),a=t.clientX}}}function j(){p.value&&(a=0,p.value=!1,document.body.style.cursor=o,document.body.removeEventListener(`mousemove`,k),document.body.removeEventListener(`mouseup`,j),document.body.removeEventListener(`mouseleave`,y))}A(()=>{e.show&&(t.value=!0)}),L(()=>e.show,e=>{e||j()}),s(()=>{j()});let P=m(()=>{let{show:t}=e,n=[[G,t]];return e.showMask||n.push([U,e.onClickoutside,void 0,{capture:!0}]),n});return l(m(()=>e.blockScroll&&t.value)),b(u,n),b(d,null),b(ee,null),{bodyRef:n,rtlEnabled:v,mergedClsPrefix:i.mergedClsPrefixRef,isMounted:i.isMountedRef,mergedTheme:i.mergedThemeRef,displayed:t,transitionName:m(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:function(){t.value=!1,e.onAfterLeave?.()},bodyDirectives:P,handleMousedownResizeTrigger:x,handleMouseenterResizeTrigger:C,handleMouseleaveResizeTrigger:w,isDragging:p,isHoverOnResizeTrigger:f}},render(){let{$slots:t,mergedClsPrefix:n}=this;return this.displayDirective===`show`||this.displayed||this.show?P((x(),f(`div`,Q,[(x(),e(K,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(x(),e(w,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>P(h(`div`,y(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${n}-drawer`,this.rtlEnabled&&`${n}-drawer--rtl`,`${n}-drawer--${this.placement}-placement`,this.isDragging&&`${n}-drawer--unselectable`,this.nativeScrollbar&&`${n}-drawer--native-scrollbar`]}),[this.resizable?(x(),f(`div`,{key:2,class:k([`${n}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${n}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Z)):null,this.nativeScrollbar?(x(),f(`div`,{key:3,class:k([`${n}-drawer-content-wrapper`,this.contentClass]),style:F(this.contentStyle),role:`none`},[H(()=>t.default?.())],6)):(x(),e(T,y({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${n}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),C(t),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[G,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:ne,cubicBezierEaseOut:re}=W,{cubicBezierEaseIn:ie,cubicBezierEaseOut:ae}=W,{cubicBezierEaseIn:oe,cubicBezierEaseOut:$}=W,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=W,le=R([E(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[R(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${oe}`}),R(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${$}`}),R(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),R(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),R(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),R(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[R(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ie}`}),R(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ae}`}),R(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),R(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),R(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),R(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[R(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),R(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),R(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),R(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),R(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),R(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[R(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ne}`}),R(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${re}`}),R(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),R(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),R(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),R(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),D(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),D(`native-scrollbar`,[E(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),V(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[D(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),E(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),E(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[D(`native-scrollbar`,[E(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),E(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),E(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),E(`drawer-header`,`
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
 `,[V(`main`,`
 flex: 1;
 `),V(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),E(`drawer-footer`,`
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
 `,[V(`resize-trigger`,`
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
 `,[V(`resize-trigger`,`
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
 `,[V(`resize-trigger`,`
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
 `,[V(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),R(`body`,[R(`>`,[E(`drawer-container`,`
 position: fixed;
 `)])]),E(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[R(`> *`,`
 pointer-events: all;
 `)]),E(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[D(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),a({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...O.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=c({name:`Drawer`,inheritAttrs:!1,props:de,setup(e){let{mergedClsPrefixRef:i,namespaceRef:a,inlineThemeDisabled:s}=r(e),c=J(),l=O(`Drawer`,`-drawer`,le,n,e,i),u=N(e.defaultWidth),d=N(e.defaultHeight),f=Y(B(e,`width`),u),p=Y(B(e,`height`),d),h=m(()=>{let{placement:t}=e;return t===`top`||t===`bottom`?``:X(f.value)}),_=m(()=>{let{placement:t}=e;return t===`left`||t===`right`?``:X(p.value)}),v=t=>{let{onUpdateWidth:n,"onUpdate:width":r}=e;n&&g(n,t),r&&g(r,t),u.value=t},y=t=>{let{onUpdateHeight:n,"onUpdate:width":r}=e;n&&g(n,t),r&&g(r,t),d.value=t},x=m(()=>[{width:h.value,height:_.value},e.drawerStyle||``]);function C(t){let{onMaskClick:n,maskClosable:r}=e;r&&T(!1),n&&n(t)}let w=o();function T(t){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=e;r&&g(r,t),i&&g(i,t),n&&!t&&g(n,t)}b(S,{isMountedRef:c,mergedThemeRef:l,mergedClsPrefixRef:i,doUpdateShow:T,doUpdateHeight:y,doUpdateWidth:v});let E=m(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:c,borderRadius:u,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=l.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":u,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":d,"--n-footer-padding":c,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),D=s?z(`drawer`,void 0,E,e):void 0;return{mergedClsPrefix:i,namespace:a,mergedBodyStyle:x,handleOutsideClick:function(e){C(e)},handleMaskClick:C,handleEsc:function(n){e.onEsc?.(),e.show&&e.closeOnEsc&&t(n)&&(w.value||T(!1))},mergedTheme:l,cssVars:s?void 0:E,themeClass:D?.themeClass,onRender:D?.onRender,isMounted:c}},render(){let{mergedClsPrefix:t}=this;return x(),e(_,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),P((x(),f(`div`,{class:k([`${t}-drawer-container`,this.namespace,this.themeClass]),style:F(this.cssVars),role:`none`},[this.showMask?(x(),e(w,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(x(),f(`div`,{key:1,"aria-hidden":!0,class:k([`${t}-drawer-mask`,this.showMask===`transparent`&&`${t}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):H(()=>null),(x(),e(te,y(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),C(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[i,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=c({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=q(S,null);e||p(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:t,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:o,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:u,footerClass:d,footerStyle:p,scrollbarProps:m,closable:h,$slots:g}=this;return x(),f(`div`,{role:`none`,class:k([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[g.header||t||h?(x(),f(`div`,{key:0,class:k([`${n}-drawer-header`,l]),style:F(u),role:`none`},[j(`div`,{class:k(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[g.header===void 0?(x(),f(v,{key:1},[H(()=>t)],64)):(x(),f(v,{key:0},[H(()=>g.header())],64))],2),H(()=>h&&(x(),e(I,{onClick:this.handleCloseClick,clsPrefix:n,class:k(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):H(()=>null),r?(x(),f(`div`,{key:2,class:k([`${n}-drawer-body`,a]),style:F(o),role:`none`},[j(`div`,{class:k([`${n}-drawer-body-content-wrapper`,s]),style:F(c),role:`none`},[H(()=>g.default?.())],6)],6)):(x(),e(T,y({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},m,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,s],contentStyle:c}),C(g),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),g.footer?(x(),f(`div`,{key:4,class:k([`${n}-drawer-footer`,d]),style:F(p),role:`none`},[H(()=>g.footer())],6)):H(()=>null)],2)}}),nt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rt=c({name:`ArrowForwardOutline`,render:function(e,t){return x(),f(`svg`,nt,t[0]||=[j(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M268 112l144 144l-144 144`},null,-1),j(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M392 256H100`},null,-1)])}});export{tt as n,et as r,rt as t};