import{B as e,Br as t,C as n,Cn as r,Ct as i,Dr as a,Dt as o,E as s,Fr as c,J as l,Jr as u,Jt as d,Kt as f,Lr as p,On as m,Or as h,Rr as g,Rt as _,St as v,Wr as y,Yr as b,Yt as x,_n as S,_r as C,_t as w,ai as T,br as E,cr as D,dr as O,en as k,hn as A,jr as j,kr as M,kt as N,li as P,ni as F,pi as I,pt as L,qt as R,ri as z,sr as B,tn as V,ui as H,ur as U,vn as W,wr as G,wt as K,xn as q,yt as J,zt as Y}from"./index-B-WChpzn.js";import{r as X}from"./Space-2d52j7Jg.js";import{n as Z}from"./Icon-lny16yKo.js";var Q=[`onMouseenter`,`onMouseleave`,`onMousedown`],$={key:1,role:`none`},ee=c({name:`NDrawerContent`,inheritAttrs:!1,props:{blockScroll:Boolean,show:{type:Boolean,default:void 0},displayDirective:{type:String,required:!0},placement:{type:String,required:!0},contentClass:String,contentStyle:[Object,String],nativeScrollbar:{type:Boolean,required:!0},scrollbarProps:Object,trapFocus:{type:Boolean,default:!0},autoFocus:{type:Boolean,default:!0},showMask:{type:[Boolean,String],required:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,onClickoutside:Function,onAfterLeave:Function,onAfterEnter:Function,onEsc:Function},setup(e){let t=P(!!e.show),n=P(null),i=g(x),o=0,s=``,c=null,u=P(!1),p=P(!1),m=a(()=>e.placement===`top`||e.placement===`bottom`),{mergedClsPrefixRef:h,mergedRtlRef:_}=r(e),v=N(`Drawer`,_,h),S=M,C=e=>{p.value=!0,o=m.value?e.clientY:e.clientX,s=document.body.style.cursor,document.body.style.cursor=m.value?`ns-resize`:`ew-resize`,document.body.addEventListener(`mousemove`,j),document.body.addEventListener(`mouseleave`,S),document.body.addEventListener(`mouseup`,M)},w=()=>{c!==null&&(window.clearTimeout(c),c=null),p.value?u.value=!0:c=window.setTimeout(()=>{u.value=!0},300)},T=()=>{c!==null&&(window.clearTimeout(c),c=null),u.value=!1},{doUpdateHeight:D,doUpdateWidth:O}=i,k=t=>{let{maxWidth:n}=e;if(n&&t>n)return n;let{minWidth:r}=e;return r&&t<r?r:t},A=t=>{let{maxHeight:n}=e;if(n&&t>n)return n;let{minHeight:r}=e;return r&&t<r?r:t};function j(t){if(p.value){if(m.value){let r=n.value?.offsetHeight||0,i=o-t.clientY;r+=e.placement===`bottom`?i:-i,r=A(r),D(r),o=t.clientY}else{let r=n.value?.offsetWidth||0,i=o-t.clientX;r+=e.placement===`right`?i:-i,r=k(r),O(r),o=t.clientX}}}function M(){p.value&&(o=0,p.value=!1,document.body.style.cursor=s,document.body.removeEventListener(`mousemove`,j),document.body.removeEventListener(`mouseup`,M),document.body.removeEventListener(`mouseleave`,S))}z(()=>{e.show&&(t.value=!0)}),F(()=>e.show,e=>{e||M()}),y(()=>{M()});let I=a(()=>{let{show:t}=e,n=[[E,t]];return e.showMask||n.push([K,e.onClickoutside,void 0,{capture:!0}]),n});return l(a(()=>e.blockScroll&&t.value)),b(d,n),b(f,null),b(R,null),{bodyRef:n,rtlEnabled:v,mergedClsPrefix:i.mergedClsPrefixRef,isMounted:i.isMountedRef,mergedTheme:i.mergedThemeRef,displayed:t,transitionName:a(()=>({right:`slide-in-from-right-transition`,left:`slide-in-from-left-transition`,top:`slide-in-from-top-transition`,bottom:`slide-in-from-bottom-transition`})[e.placement]),handleAfterLeave:function(){t.value=!1,e.onAfterLeave?.()},bodyDirectives:I,handleMousedownResizeTrigger:C,handleMouseenterResizeTrigger:w,handleMouseleaveResizeTrigger:T,isDragging:p,isHoverOnResizeTrigger:u}},render(){let{$slots:e,mergedClsPrefix:n}=this;return this.displayDirective===`show`||this.displayed||this.show?T((u(),j(`div`,$,[(u(),M(J,{disabled:!this.showMask||!this.trapFocus,active:this.show,autoFocus:this.autoFocus,onEsc:this.onEsc},{default:()=>(u(),M(C,{name:this.transitionName,appear:this.isMounted,onAfterEnter:this.onAfterEnter,onAfterLeave:this.handleAfterLeave},{default:()=>T(p(`div`,t(this.$attrs,{role:`dialog`,ref:`bodyRef`,"aria-modal":`true`,class:[`${n}-drawer`,this.rtlEnabled&&`${n}-drawer--rtl`,`${n}-drawer--${this.placement}-placement`,this.isDragging&&`${n}-drawer--unselectable`,this.nativeScrollbar&&`${n}-drawer--native-scrollbar`]}),[this.resizable?(u(),j(`div`,{key:2,class:A([`${n}-drawer__resize-trigger`,(this.isDragging||this.isHoverOnResizeTrigger)&&`${n}-drawer__resize-trigger--hover`]),onMouseenter:this.handleMouseenterResizeTrigger,onMouseleave:this.handleMouseleaveResizeTrigger,onMousedown:this.handleMousedownResizeTrigger},null,42,Q)):null,this.nativeScrollbar?(u(),j(`div`,{key:3,class:A([`${n}-drawer-content-wrapper`,this.contentClass]),style:I(this.contentStyle),role:`none`},[W(()=>e.default?.())],6)):(u(),M(w,t({key:4},this.scrollbarProps,{contentStyle:this.contentStyle,contentClass:[`${n}-drawer-content-wrapper`,this.contentClass],theme:this.mergedTheme.peers.Scrollbar,themeOverrides:this.mergedTheme.peerOverrides.Scrollbar}),S(e),1040,[`contentStyle`,`contentClass`,`theme`,`themeOverrides`]))]),this.bodyDirectives)},1032,[`name`,`appear`,`onAfterEnter`,`onAfterLeave`]))},1032,[`disabled`,`active`,`autoFocus`,`onEsc`]))])),[[E,this.displayDirective===`if`||this.displayed||this.show]]):null}}),{cubicBezierEaseIn:te,cubicBezierEaseOut:ne}=q,{cubicBezierEaseIn:re,cubicBezierEaseOut:ie}=q,{cubicBezierEaseIn:ae,cubicBezierEaseOut:oe}=q,{cubicBezierEaseIn:se,cubicBezierEaseOut:ce}=q,le=B([D(`drawer`,`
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
 `,[function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-right`}={}){return[B(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${ae}`}),B(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${oe}`}),B(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),B(`&.${n}-transition-enter-from`,{transform:`translateX(100%)`}),B(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),B(`&.${n}-transition-leave-to`,{transform:`translateX(100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-left`}={}){return[B(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${re}`}),B(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ie}`}),B(`&.${n}-transition-enter-to`,{transform:`translateX(0)`}),B(`&.${n}-transition-enter-from`,{transform:`translateX(-100%)`}),B(`&.${n}-transition-leave-from`,{transform:`translateX(0)`}),B(`&.${n}-transition-leave-to`,{transform:`translateX(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-top`}={}){return[B(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${se}`}),B(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ce}`}),B(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),B(`&.${n}-transition-enter-from`,{transform:`translateY(-100%)`}),B(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),B(`&.${n}-transition-leave-to`,{transform:`translateY(-100%)`})]}(),function({duration:e=`0.3s`,leaveDuration:t=`0.2s`,name:n=`slide-in-from-bottom`}={}){return[B(`&.${n}-transition-leave-active`,{transition:`transform ${t} ${te}`}),B(`&.${n}-transition-enter-active`,{transition:`transform ${e} ${ne}`}),B(`&.${n}-transition-enter-to`,{transform:`translateY(0)`}),B(`&.${n}-transition-enter-from`,{transform:`translateY(100%)`}),B(`&.${n}-transition-leave-from`,{transform:`translateY(0)`}),B(`&.${n}-transition-leave-to`,{transform:`translateY(100%)`})]}(),O(`unselectable`,`
 user-select: none; 
 -webkit-user-select: none;
 `),O(`native-scrollbar`,[D(`drawer-content-wrapper`,`
 overflow: auto;
 height: 100%;
 `)]),U(`resize-trigger`,`
 position: absolute;
 background-color: #0000;
 transition: background-color .3s var(--n-bezier);
 `,[O(`hover`,`
 background-color: var(--n-resize-trigger-color-hover);
 `)]),D(`drawer-content-wrapper`,`
 box-sizing: border-box;
 `),D(`drawer-content`,`
 height: 100%;
 display: flex;
 flex-direction: column;
 `,[O(`native-scrollbar`,[D(`drawer-body-content-wrapper`,`
 height: 100%;
 overflow: auto;
 `)]),D(`drawer-body`,`
 flex: 1 0 0;
 overflow: hidden;
 `),D(`drawer-body-content-wrapper`,`
 box-sizing: border-box;
 padding: var(--n-body-padding);
 `),D(`drawer-header`,`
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
 `,[U(`main`,`
 flex: 1;
 `),U(`close`,`
 margin-left: 6px;
 transition:
 background-color .3s var(--n-bezier),
 color .3s var(--n-bezier);
 `)]),D(`drawer-footer`,`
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
 `,[U(`resize-trigger`,`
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
 `,[U(`resize-trigger`,`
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
 `,[U(`resize-trigger`,`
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
 `,[U(`resize-trigger`,`
 width: 100%;
 height: 3px;
 top: 0;
 left: 0;
 transform: translateY(-1.5px);
 cursor: ns-resize;
 `)])]),B(`body`,[B(`>`,[D(`drawer-container`,`
 position: fixed;
 `)])]),D(`drawer-container`,`
 position: relative;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 pointer-events: none;
 `,[B(`> *`,`
 pointer-events: all;
 `)]),D(`drawer-mask`,`
 background-color: rgba(0, 0, 0, .3);
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `,[O(`invisible`,`
 background-color: rgba(0, 0, 0, 0)
 `),o({enterDuration:`0.2s`,leaveDuration:`0.2s`,enterCubicBezier:`var(--n-bezier-in)`,leaveCubicBezier:`var(--n-bezier-out)`})])]),ue=[`onClick`],de={...k.props,show:Boolean,width:[Number,String],height:[Number,String],placement:{type:String,default:`right`},maskClosable:{type:Boolean,default:!0},showMask:{type:[Boolean,String],default:!0},to:[String,Object],displayDirective:{type:String,default:`if`},nativeScrollbar:{type:Boolean,default:!0},zIndex:Number,onMaskClick:Function,scrollbarProps:Object,contentClass:String,contentStyle:[Object,String],trapFocus:{type:Boolean,default:!0},onEsc:Function,autoFocus:{type:Boolean,default:!0},closeOnEsc:{type:Boolean,default:!0},blockScroll:{type:Boolean,default:!0},maxWidth:Number,maxHeight:Number,minWidth:Number,minHeight:Number,resizable:Boolean,defaultWidth:{type:[Number,String],default:251},defaultHeight:{type:[Number,String],default:251},onUpdateWidth:[Function,Array],onUpdateHeight:[Function,Array],"onUpdate:width":[Function,Array],"onUpdate:height":[Function,Array],"onUpdate:show":[Function,Array],onUpdateShow:[Function,Array],onAfterEnter:Function,onAfterLeave:Function,drawerStyle:[String,Object],drawerClass:String,target:null,onShow:Function,onHide:Function},et=c({name:`Drawer`,inheritAttrs:!1,props:de,setup(t){let{mergedClsPrefixRef:i,namespaceRef:o,inlineThemeDisabled:c}=r(t),l=Y(),u=k(`Drawer`,`-drawer`,le,n,t,i),d=P(t.defaultWidth),f=P(t.defaultHeight),p=X(H(t,`width`),d),m=X(H(t,`height`),f),h=a(()=>{let{placement:e}=t;return e===`top`||e===`bottom`?``:Z(p.value)}),g=a(()=>{let{placement:e}=t;return e===`left`||e===`right`?``:Z(m.value)}),v=e=>{let{onUpdateWidth:n,"onUpdate:width":r}=t;n&&_(n,e),r&&_(r,e),d.value=e},y=e=>{let{onUpdateHeight:n,"onUpdate:width":r}=t;n&&_(n,e),r&&_(r,e),f.value=e},S=a(()=>[{width:h.value,height:g.value},t.drawerStyle||``]);function C(e){let{onMaskClick:n,maskClosable:r}=t;r&&T(!1),n&&n(e)}let w=s();function T(e){let{onHide:n,onUpdateShow:r,"onUpdate:show":i}=t;r&&_(r,e),i&&_(i,e),n&&!e&&_(n,e)}b(x,{isMountedRef:l,mergedThemeRef:u,mergedClsPrefixRef:i,doUpdateShow:T,doUpdateHeight:y,doUpdateWidth:v});let E=a(()=>{let{common:{cubicBezierEaseInOut:e,cubicBezierEaseIn:t,cubicBezierEaseOut:n},self:{color:r,textColor:i,boxShadow:a,lineHeight:o,headerPadding:s,footerPadding:c,borderRadius:l,bodyPadding:d,titleFontSize:f,titleTextColor:p,titleFontWeight:m,headerBorderBottom:h,footerBorderTop:g,closeIconColor:_,closeIconColorHover:v,closeIconColorPressed:y,closeColorHover:b,closeColorPressed:x,closeIconSize:S,closeSize:C,closeBorderRadius:w,resizableTriggerColorHover:T}}=u.value;return{"--n-line-height":o,"--n-color":r,"--n-border-radius":l,"--n-text-color":i,"--n-box-shadow":a,"--n-bezier":e,"--n-bezier-out":n,"--n-bezier-in":t,"--n-header-padding":s,"--n-body-padding":d,"--n-footer-padding":c,"--n-title-text-color":p,"--n-title-font-size":f,"--n-title-font-weight":m,"--n-header-border-bottom":h,"--n-footer-border-top":g,"--n-close-icon-color":_,"--n-close-icon-color-hover":v,"--n-close-icon-color-pressed":y,"--n-close-size":C,"--n-close-color-hover":b,"--n-close-color-pressed":x,"--n-close-icon-size":S,"--n-close-border-radius":w,"--n-resize-trigger-color-hover":T}}),D=c?V(`drawer`,void 0,E,t):void 0;return{mergedClsPrefix:i,namespace:o,mergedBodyStyle:S,handleOutsideClick:function(e){C(e)},handleMaskClick:C,handleEsc:function(n){t.onEsc?.(),t.show&&t.closeOnEsc&&e(n)&&(w.value||T(!1))},mergedTheme:u,cssVars:c?void 0:E,themeClass:D?.themeClass,onRender:D?.onRender,isMounted:l}},render(){let{mergedClsPrefix:e}=this;return u(),M(v,{to:this.to,show:this.show},{default:()=>(this.onRender?.(),T((u(),j(`div`,{class:A([`${e}-drawer-container`,this.namespace,this.themeClass]),style:I(this.cssVars),role:`none`},[this.showMask?(u(),M(C,{key:0,name:`fade-in-transition`,appear:this.isMounted},{default:()=>this.show?(u(),j(`div`,{key:1,"aria-hidden":!0,class:A([`${e}-drawer-mask`,this.showMask===`transparent`&&`${e}-drawer-mask--invisible`]),onClick:this.handleMaskClick},null,10,ue)):null},1032,[`appear`])):W(()=>null),(u(),M(ee,t(this.$attrs,{class:[this.drawerClass,this.$attrs.class],style:[this.mergedBodyStyle,this.$attrs.style],blockScroll:this.blockScroll,contentStyle:this.contentStyle,contentClass:this.contentClass,placement:this.placement,scrollbarProps:this.scrollbarProps,show:this.show,displayDirective:this.displayDirective,nativeScrollbar:this.nativeScrollbar,onAfterEnter:this.onAfterEnter,onAfterLeave:this.onAfterLeave,trapFocus:this.trapFocus,autoFocus:this.autoFocus,resizable:this.resizable,maxHeight:this.maxHeight,minHeight:this.minHeight,maxWidth:this.maxWidth,minWidth:this.minWidth,showMask:this.showMask,onEsc:this.handleEsc,onClickoutside:this.handleOutsideClick}),S(this.$slots),1040,[`class`,`style`,`blockScroll`,`contentStyle`,`contentClass`,`placement`,`scrollbarProps`,`show`,`displayDirective`,`nativeScrollbar`,`onAfterEnter`,`onAfterLeave`,`trapFocus`,`autoFocus`,`resizable`,`maxHeight`,`minHeight`,`maxWidth`,`minWidth`,`showMask`,`onEsc`,`onClickoutside`]))],6)),[[i,{zIndex:this.zIndex,enabled:this.show}]]))},1032,[`to`,`show`])}}),tt=c({name:`DrawerContent`,props:{title:String,headerClass:String,headerStyle:[Object,String],footerClass:String,footerStyle:[Object,String],bodyClass:String,bodyStyle:[Object,String],bodyContentClass:String,bodyContentStyle:[Object,String],nativeScrollbar:{type:Boolean,default:!0},scrollbarProps:Object,closable:Boolean},slots:Object,setup(){let e=g(x,null);e||m(`drawer-content`,"`n-drawer-content` must be placed inside `n-drawer`.");let{doUpdateShow:t}=e;return{handleCloseClick:function(){t(!1)},mergedTheme:e.mergedThemeRef,mergedClsPrefix:e.mergedClsPrefixRef}},render(){let{title:e,mergedClsPrefix:n,nativeScrollbar:r,mergedTheme:i,bodyClass:a,bodyStyle:o,bodyContentClass:s,bodyContentStyle:c,headerClass:l,headerStyle:d,footerClass:f,footerStyle:p,scrollbarProps:m,closable:g,$slots:_}=this;return u(),j(`div`,{role:`none`,class:A([`${n}-drawer-content`,r&&`${n}-drawer-content--native-scrollbar`])},[_.header||e||g?(u(),j(`div`,{key:0,class:A([`${n}-drawer-header`,l]),style:I(d),role:`none`},[h(`div`,{class:A(`${n}-drawer-header__main`),role:`heading`,"aria-level":`1`},[_.header===void 0?(u(),j(G,{key:1},[W(()=>e)],64)):(u(),j(G,{key:0},[W(()=>_.header())],64))],2),W(()=>g&&(u(),M(L,{onClick:this.handleCloseClick,clsPrefix:n,class:A(`${n}-drawer-header__close`),absolute:!0},null,8,[`onClick`,`clsPrefix`,`class`])))],6)):W(()=>null),r?(u(),j(`div`,{key:2,class:A([`${n}-drawer-body`,a]),style:I(o),role:`none`},[h(`div`,{class:A([`${n}-drawer-body-content-wrapper`,s]),style:I(c),role:`none`},[W(()=>_.default?.())],6)],6)):(u(),M(w,t({key:3,themeOverrides:i.peerOverrides.Scrollbar,theme:i.peers.Scrollbar},m,{class:`${n}-drawer-body`,contentClass:[`${n}-drawer-body-content-wrapper`,s],contentStyle:c}),S(_),1040,[`themeOverrides`,`theme`,`class`,`contentClass`,`contentStyle`])),_.footer?(u(),j(`div`,{key:4,class:A([`${n}-drawer-footer`,f]),style:I(p),role:`none`},[W(()=>_.footer())],6)):W(()=>null)],2)}}),nt={xmlns:`http://www.w3.org/2000/svg`,"xmlns:xlink":`http://www.w3.org/1999/xlink`,viewBox:`0 0 512 512`},rt=c({name:`ArrowForwardOutline`,render:function(e,t){return u(),j(`svg`,nt,t[0]||=[h(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M268 112l144 144l-144 144`},null,-1),h(`path`,{fill:`none`,stroke:`currentColor`,"stroke-linecap":`round`,"stroke-linejoin":`round`,"stroke-width":`48`,d:`M392 256H100`},null,-1)])}});export{tt as n,et as r,rt as t};