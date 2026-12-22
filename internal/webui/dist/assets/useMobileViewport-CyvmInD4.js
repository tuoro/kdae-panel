import{An as e,Ar as t,Br as n,Dn as r,Dr as i,Gt as a,Jt as o,Kr as s,M as c,Mr as l,N as u,Nn as d,Pr as f,Q as p,Qr as m,Rr as h,Rt as g,Sn as _,Ur as v,Ut as y,Vr as b,Vt as x,X as S,Xt as C,Yr as w,Yt as T,Zr as E,Zt as D,_r as O,ai as k,bn as A,bt as ee,di as j,dr as M,fi as N,fr as P,gr as F,hr as I,in as te,jr as L,li as ne,mr as R,qr as z,qt as B,rn as V,ui as H,vn as re,xr as ie,yn as U}from"./index-6tnULBUj.js";import{a as ae,d as oe,g as W,i as G,r as K,s as se,t as ce,u as le}from"./create-DlRIlpe4.js";import{t as ue}from"./use-merged-state-5lhVmT7a.js";import{t as de}from"./Icon-BUz0ulsm.js";function et(e={},t){let n=ne({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:r,keyup:i}=e,a=e=>{switch(e.key){case`Control`:n.ctrl=!0;break;case`Meta`:n.command=!0,n.win=!0;break;case`Shift`:n.shift=!0;break;case`Tab`:n.tab=!0}r!==void 0&&Object.keys(r).forEach(t=>{if(t!==e.key)return;let n=r[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},c=e=>{switch(e.key){case`Control`:n.ctrl=!1;break;case`Meta`:n.command=!1,n.win=!1;break;case`Shift`:n.shift=!1;break;case`Tab`:n.tab=!1}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},l=()=>{(t===void 0||t.value)&&(o(`keydown`,document,a),o(`keyup`,document,c)),t!==void 0&&k(t,e=>{e?(o(`keydown`,document,a),o(`keyup`,document,c)):(B(`keydown`,document,a),B(`keyup`,document,c))})};return y()?(s(l),z(()=>{(t===void 0||t.value)&&(B(`keydown`,document,a),B(`keyup`,document,c))})):l(),H(n)}var q=h({name:`ChevronRight`,render(){return(()=>{let e=re(`6ab04425f4fcb756`);return e[0]||=L(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[L(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function J(e){return t=>{e.value=t?t.$el:null}}var tt={...G,...V.props},nt=h({name:`Tooltip`,props:tt,slots:Object,__popover__:!0,setup(e){let{mergedClsPrefixRef:n}=r(e),i=V(`Tooltip`,`-tooltip`,void 0,c,e,n),a=j(null);return{syncPosition(){a.value.syncPosition()},setShow(e){a.value.setShow(e)},popoverRef:a,mergedTheme:i,popoverThemeOverrides:t(()=>i.value.self)}},render(){let{mergedTheme:e,internalExtraClass:t}=this;return n(K,{...this.$props,theme:e.peers.Popover,themeOverrides:e.peerOverrides.Popover,builtinThemeOverrides:this.popoverThemeOverrides,internalExtraClass:t.concat(`tooltip`),ref:`popoverRef`},this.$slots)}}),Y=e(`n-dropdown-menu`),X=e(`n-dropdown`),Z=e(`n-dropdown-option`),Q=h({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return E(),f(`div`,{class:U(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function $(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function rt(e){return e.type===`divider`}function it(e,t,n){if(!t)return e;let r=j(e.value),i=null;return k(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var at=h({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let n=b(X),{hoverKeyRef:r,keyboardKeyRef:i,lastToggledSubmenuKeyRef:o,pendingKeyPathRef:s,activeKeyPathRef:c,animatedRef:l,mergedShowRef:u,renderLabelRef:d,renderIconRef:f,labelFieldRef:p,childrenFieldRef:h,renderOptionRef:g,nodePropsRef:_,menuPropsRef:v}=n,y=b(Z,null),x=b(Y),S=b(T),C=t(()=>e.tmNode.rawNode),w=t(()=>{let{value:t}=h;return $(e.tmNode.rawNode,t)}),E=t(()=>{let{disabled:t}=e.tmNode;return t}),D=it(t(()=>{if(!w.value)return!1;let{key:t,disabled:n}=e.tmNode;if(n)return!1;let{value:a}=r,{value:c}=i,{value:l}=o,{value:u}=s;return a===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,t(()=>i.value===null&&!l.value)),O=t(()=>!!y?.enteringSubmenuRef.value),k=j(!1);m(Z,{enteringSubmenuRef:k});function A(){let{parentKey:t,tmNode:n}=e;n.disabled||u.value&&(o.value=t,i.value=null,r.value=n.key)}return{labelField:p,renderLabel:d,renderIcon:f,siblingHasIcon:x.showIconRef,siblingHasSubmenu:x.hasSubmenuRef,menuProps:v,popoverBody:S,animated:l,mergedShowSubmenu:t(()=>D.value&&!O.value),rawNode:C,hasSubmenu:w,pending:a(()=>{let{value:t}=s,{key:n}=e.tmNode;return t.includes(n)}),childActive:a(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:a(()=>{let{value:t}=c,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:E,renderOption:g,nodeProps:_,handleClick:function(){let{value:t}=w,{tmNode:r}=e;u.value&&!t&&!r.disabled&&(n.doSelect(r.key,r.rawNode),n.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||u.value&&r.value!==t.key&&A()},handleMouseEnter:A,handleMouseLeave:function(t){if(e.tmNode.disabled||!u.value)return;let{relatedTarget:n}=t;n&&!W({target:n},`dropdownOption`)&&!W({target:n},`scrollbarRail`)&&(r.value=null)},handleSubmenuBeforeEnter:function(){k.value=!0},handleSubmenuAfterEnter:function(){k.value=!1}}},render(){let{animated:e,rawNode:t,mergedShowSubmenu:r,clsPrefix:a,siblingHasIcon:o,siblingHasSubmenu:s,renderLabel:c,renderIcon:u,renderOption:d,nodeProps:m,props:h,scrollable:g}=this,y=null;if(r){let e=this.menuProps?.(t,t.children);y=(E(),l(lt,v({key:1},e,{clsPrefix:a,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let b={class:[`${a}-dropdown-option-body`,this.pending&&`${a}-dropdown-option-body--pending`,this.active&&`${a}-dropdown-option-body--active`,this.childActive&&`${a}-dropdown-option-body--child-active`,this.mergedDisabled&&`${a}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},x=m?.(t),S=(E(),f(`div`,v({class:[`${a}-dropdown-option`,x?.class],"data-dropdown-option":!0},x),[_(()=>n(`div`,v(b,h),[(E(),f(`div`,{class:U([`${a}-dropdown-option-body__prefix`,o&&`${a}-dropdown-option-body__prefix--show-icon`])},[_(()=>[u?u(t):p(t.icon)])],2)),(E(),f(`div`,{"data-dropdown-option":!0,class:U(`${a}-dropdown-option-body__label`)},[c?(E(),f(i,{key:0},[_(()=>c(t))],64)):(E(),f(i,{key:1},[_(()=>p(t[this.labelField]??t.title))],64))],2)),(E(),f(`div`,{"data-dropdown-option":!0,class:U([`${a}-dropdown-option-body__suffix`,s&&`${a}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(E(),l(de,{key:0},{_:1,default:A(()=>(E(),l(q)))})):_(()=>null)],2))])),this.hasSubmenu?(E(),l(oe,{key:0},{default:()=>[(E(),l(le,null,{default:()=>(E(),f(`div`,{class:U(`${a}-dropdown-offset-container`)},[(E(),l(se,{show:this.mergedShowSubmenu,placement:this.placement,to:g&&this.popoverBody||void 0,teleportDisabled:!g},{default:()=>(E(),f(`div`,{class:U(`${a}-dropdown-menu-wrapper`)},[e?(E(),l(ie,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>y},1032,[`onBeforeEnter`,`onAfterEnter`])):(E(),f(i,{key:1},[_(()=>y)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):_(()=>null)],16));return d?d({node:S,option:t}):S}}),ot=h({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=b(Y),{renderLabelRef:n,labelFieldRef:r,nodePropsRef:i,renderOptionRef:a}=b(X);return{labelField:r,showIcon:e,hasSubmenu:t,renderLabel:n,nodeProps:i,renderOption:a}},render(){let{clsPrefix:e,hasSubmenu:t,showIcon:n,nodeProps:r,renderLabel:a,renderOption:o}=this,{rawNode:s}=this.tmNode,c=(E(),f(`div`,v({class:`${e}-dropdown-option`},r?.(s)),[L(`div`,{class:U(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[L(`div`,{"data-dropdown-option":!0,class:U([`${e}-dropdown-option-body__prefix`,n&&`${e}-dropdown-option-body__prefix--show-icon`])},[_(()=>p(s.icon))],2),L(`div`,{class:U(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[a?(E(),f(i,{key:0},[_(()=>a(s))],64)):(E(),f(i,{key:1},[_(()=>p(s.title??s[this.labelField]))],64))],2),L(`div`,{class:U([`${e}-dropdown-option-body__suffix`,t&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return o?o({node:c,option:s}):c}}),st=h({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:e,parentKey:t,clsPrefix:r}=this,{children:a}=e;return E(),f(i,null,[(E(),l(ot,{clsPrefix:r,tmNode:e,key:e.key},null,8,[`clsPrefix`,`tmNode`])),_(()=>a?.map(e=>{let{rawNode:i}=e;return i.show===!1?null:rt(i)?n(Q,{clsPrefix:r,key:e.key}):e.isGroup?(d(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(E(),l(at,{clsPrefix:r,tmNode:e,parentKey:t,key:e.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),ct=h({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return n(`div`,t,[e?.()])}}),lt=h({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:n,childrenFieldRef:r}=b(X);m(Y,{showIconRef:t(()=>{let t=n.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>t?t(e):e.icon);let{rawNode:n}=e;return t?t(n):n.icon})}),hasSubmenuRef:t(()=>{let{value:t}=r;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>$(e,t));let{rawNode:n}=e;return $(n,t)})})});let i=j(null);return m(C,null),m(D,null),m(T,i),{bodyRef:i}},render(){let{parentKey:e,clsPrefix:t,scrollable:n}=this,r=this.tmNodes.map(r=>{let{rawNode:i}=r;return i.show===!1?null:i.type===`render`?(E(),l(ct,{tmNode:r,key:r.key},null,8,[`tmNode`])):rt(i)?(E(),l(Q,{clsPrefix:t,key:r.key},null,8,[`clsPrefix`])):i.type===`group`?(E(),l(st,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(E(),l(at,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key,props:i.props,scrollable:n},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return E(),f(`div`,{class:U([`${t}-dropdown-menu`,n&&`${t}-dropdown-menu--scrollable`]),ref:`bodyRef`},[n?(E(),l(ee,{key:0,contentClass:`${t}-dropdown-menu__content`},{default:()=>r},1032,[`contentClass`])):(E(),f(i,{key:1},[_(()=>r)],64)),this.showArrow?(E(),f(i,{key:2},[_(()=>ae({clsPrefix:t,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):_(()=>null)],2)}}),ut=P(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[S(),P(`dropdown-option`,`
 position: relative;
 `,[M(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[M(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),P(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[M(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),F(`disabled`,[I(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),M(`&::before`,`background-color: var(--n-option-color-hover);`)]),I(`active`,`
 color: var(--n-option-text-color-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),M(`&::before`,`background-color: var(--n-option-color-active);`)]),I(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),I(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),I(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[R(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[I(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),R(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[I(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),P(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),R(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),R(`suffix`,`
 box-sizing: border-box;
 flex-grow: 0;
 flex-shrink: 0;
 display: flex;
 justify-content: flex-end;
 align-items: center;
 min-width: var(--n-option-suffix-width);
 padding: 0 8px;
 transition: color .3s var(--n-bezier);
 color: var(--n-suffix-color);
 z-index: 1;
 `,[I(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),P(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),P(`dropdown-menu`,`pointer-events: all;`)]),P(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),P(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),P(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),M(`>`,[P(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),F(`scrollable`,`
 padding: var(--n-padding);
 `),I(`scrollable`,[R(`content`,`
 padding: var(--n-padding);
 `)])]),dt={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},en=Object.keys(G),tn={...G,...dt,...V.props},nn=h({name:`Dropdown`,inheritAttrs:!1,props:tn,setup(e){let n=j(!1),i=ue(N(e,`show`),n),o=t(()=>{let{keyField:t,childrenField:n}=e;return ce(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),s=t(()=>o.value.treeNodes),c=j(null),l=j(null),d=j(null),f=t(()=>c.value??l.value??d.value??null),p=t(()=>o.value.getPath(f.value).keyPath),h=t(()=>o.value.getPath(e.value).keyPath);et({keydown:{ArrowUp:{prevent:!0,handler:function(){E(`up`)}},ArrowRight:{prevent:!0,handler:function(){E(`right`)}},ArrowDown:{prevent:!0,handler:function(){E(`down`)}},ArrowLeft:{prevent:!0,handler:function(){E(`left`)}},Enter:{prevent:!0,handler:function(){let e=T();e?.isLeaf&&i.value&&(S(e.key,e.rawNode),C(!1))}},Escape:function(){C(!1)}}},a(()=>e.keyboard&&i.value));let{mergedClsPrefixRef:g,inlineThemeDisabled:_,mergedComponentPropsRef:v}=r(e),y=t(()=>e.size||v?.value?.Dropdown?.size||`medium`),b=V(`Dropdown`,`-dropdown`,ut,u,e,g);m(X,{labelFieldRef:N(e,`labelField`),childrenFieldRef:N(e,`childrenField`),renderLabelRef:N(e,`renderLabel`),renderIconRef:N(e,`renderIcon`),hoverKeyRef:c,keyboardKeyRef:l,lastToggledSubmenuKeyRef:d,pendingKeyPathRef:p,activeKeyPathRef:h,animatedRef:N(e,`animated`),mergedShowRef:i,nodePropsRef:N(e,`nodeProps`),renderOptionRef:N(e,`renderOption`),menuPropsRef:N(e,`menuProps`),doSelect:S,doUpdateShow:C}),k(i,t=>{!e.animated&&!t&&w()});function S(t,n){let{onSelect:r}=e;r&&x(r,t,n)}function C(t){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&x(r,t),i&&x(i,t),n.value=t}function w(){c.value=null,l.value=null,d.value=null}function T(){let{value:e}=o,{value:t}=f;return!e||t===null?null:e.getNode(t)??null}function E(e){let{value:t}=f,{value:{getFirstAvailableNode:n}}=o,r=null;if(t===null){let e=n();e!==null&&(r=e.key)}else{let t=T();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(r=n.key)}}r!==null&&(c.value=null,l.value=r)}let D=t(()=>{let{inverted:t}=e,n=y.value,{common:{cubicBezierEaseInOut:r},self:i}=b.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[O(`optionIconSuffixWidth`,n)]:l,[O(`optionSuffixWidth`,n)]:u,[O(`optionIconPrefixWidth`,n)]:d,[O(`optionPrefixWidth`,n)]:f,[O(`fontSize`,n)]:p,[O(`optionHeight`,n)]:m,[O(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),A=_?te(`dropdown`,t(()=>`${y.value[0]}${e.inverted?`i`:``}`),D,e):void 0;return{mergedClsPrefix:g,mergedTheme:b,mergedSize:y,tmNodes:s,mergedShow:i,handleAfterLeave:()=>{e.animated&&w()},doUpdateShow:C,cssVars:_?void 0:D,themeClass:A?.themeClass,onRender:A?.onRender}},render(){let e=(e,t,r,i,a)=>{let{mergedClsPrefix:o,menuProps:s}=this;this.onRender?.();let c=s?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},l={ref:J(t),class:[e,`${o}-dropdown`,`${o}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:o,tmNodes:this.tmNodes,style:[...r,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:i,onMouseleave:a};return n(lt,v(this.$attrs,l,c))},{mergedTheme:t}=this,r={show:this.mergedShow,theme:t.peers.Popover,themeOverrides:t.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return E(),l(K,g(this.$props,en,r),{_:1,trigger:A(()=>this.$slots.default?.())},16)}}),rn=`(max-width: 767px)`;function an(){let e=window.matchMedia(rn),t=j(e.matches),n=e=>{t.value=e.matches};return w(()=>e.addEventListener(`change`,n)),z(()=>e.removeEventListener(`change`,n)),H(t)}export{q as a,J as i,nn as n,nt as r,an as t};