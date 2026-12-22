import{Br as e,Bt as t,Cn as n,Dr as r,En as i,Fr as a,Ft as o,Gt as s,Ht as c,Jr as l,Jt as u,Kt as d,Lr as f,N as p,Or as m,Rr as h,Rt as g,Ur as _,Wr as v,Wt as y,X as b,Y as x,Yr as S,_r as C,ci as w,cr as T,dr as E,en as D,fr as O,gn as k,hn as A,jr as j,kn as ee,kr as M,li as N,mn as te,ni as P,pr as F,qt as ne,si as re,sr as I,tn as ie,ui as L,ur as R,vn as z,vt as ae,wr as B}from"./index-B-WChpzn.js";import{a as oe,h as V,i as H,l as se,o as ce,r as le,t as ue,u as de}from"./create-7iNdOz00.js";import{t as et}from"./Icon-lny16yKo.js";import{r as tt}from"./Space-2d52j7Jg.js";function nt(e={},n){let r=re({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:i,keyup:a}=e,o=e=>{switch(e.key){case`Control`:r.ctrl=!0;break;case`Meta`:r.command=!0,r.win=!0;break;case`Shift`:r.shift=!0;break;case`Tab`:r.tab=!0}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},c=e=>{switch(e.key){case`Control`:r.ctrl=!1;break;case`Meta`:r.command=!1,r.win=!1;break;case`Shift`:r.shift=!1;break;case`Tab`:r.tab=!1}a!==void 0&&Object.keys(a).forEach(t=>{if(t!==e.key)return;let n=a[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},l=()=>{(n===void 0||n.value)&&(s(`keydown`,document,o),s(`keyup`,document,c)),n!==void 0&&P(n,e=>{e?(s(`keydown`,document,o),s(`keyup`,document,c)):(y(`keydown`,document,o),y(`keyup`,document,c))})};return t()?(_(l),v(()=>{(n===void 0||n.value)&&(y(`keydown`,document,o),y(`keyup`,document,c))})):l(),w(r)}var U=a({name:`ChevronRight`,render(){return(()=>{let e=te(`6ab04425f4fcb756`);return e[0]||=m(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[m(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function W(e){return t=>{e.value=t?t.$el:null}}var G=i(`n-dropdown-menu`),K=i(`n-dropdown`),q=i(`n-dropdown-option`),J=a({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return l(),j(`div`,{class:A(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function Y(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function X(e){return e.type===`divider`}function Z(e,t,n){if(!t)return e;let r=N(e.value),i=null;return P(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Q=a({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(e){let t=h(K),{hoverKeyRef:n,keyboardKeyRef:i,lastToggledSubmenuKeyRef:a,pendingKeyPathRef:o,activeKeyPathRef:s,animatedRef:l,mergedShowRef:u,renderLabelRef:f,renderIconRef:p,labelFieldRef:m,childrenFieldRef:g,renderOptionRef:_,nodePropsRef:v,menuPropsRef:y}=t,b=h(q,null),x=h(G),C=h(d),w=r(()=>e.tmNode.rawNode),T=r(()=>{let{value:t}=g;return Y(e.tmNode.rawNode,t)}),E=r(()=>{let{disabled:t}=e.tmNode;return t}),D=Z(r(()=>{if(!T.value)return!1;let{key:t,disabled:r}=e.tmNode;if(r)return!1;let{value:s}=n,{value:c}=i,{value:l}=a,{value:u}=o;return s===null?c===null?l!==null&&u.includes(t):u.includes(t)&&u[u.length-1]!==t:u.includes(t)}),300,r(()=>i.value===null&&!l.value)),O=r(()=>!!b?.enteringSubmenuRef.value),k=N(!1);S(q,{enteringSubmenuRef:k});function A(){let{parentKey:t,tmNode:r}=e;r.disabled||u.value&&(a.value=t,i.value=null,n.value=r.key)}return{labelField:m,renderLabel:f,renderIcon:p,siblingHasIcon:x.showIconRef,siblingHasSubmenu:x.hasSubmenuRef,menuProps:y,popoverBody:C,animated:l,mergedShowSubmenu:r(()=>D.value&&!O.value),rawNode:w,hasSubmenu:T,pending:c(()=>{let{value:t}=o,{key:n}=e.tmNode;return t.includes(n)}),childActive:c(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r<t.length-1}),active:c(()=>{let{value:t}=s,{key:n}=e.tmNode,r=t.findIndex(e=>n===e);return r!==-1&&r===t.length-1}),mergedDisabled:E,renderOption:_,nodeProps:v,handleClick:function(){let{value:n}=T,{tmNode:r}=e;u.value&&!n&&!r.disabled&&(t.doSelect(r.key,r.rawNode),t.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:t}=e;t.disabled||u.value&&n.value!==t.key&&A()},handleMouseEnter:A,handleMouseLeave:function(t){if(e.tmNode.disabled||!u.value)return;let{relatedTarget:r}=t;r&&!V({target:r},`dropdownOption`)&&!V({target:r},`scrollbarRail`)&&(n.value=null)},handleSubmenuBeforeEnter:function(){k.value=!0},handleSubmenuAfterEnter:function(){k.value=!1}}},render(){let{animated:t,rawNode:n,mergedShowSubmenu:r,clsPrefix:i,siblingHasIcon:a,siblingHasSubmenu:o,renderLabel:s,renderIcon:c,renderOption:u,nodeProps:d,props:p,scrollable:m}=this,h=null;if(r){let t=this.menuProps?.(n,n.children);h=(l(),M($,e({key:1},t,{clsPrefix:i,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let g={class:[`${i}-dropdown-option-body`,this.pending&&`${i}-dropdown-option-body--pending`,this.active&&`${i}-dropdown-option-body--active`,this.childActive&&`${i}-dropdown-option-body--child-active`,this.mergedDisabled&&`${i}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},_=d?.(n),v=(l(),j(`div`,e({class:[`${i}-dropdown-option`,_?.class],"data-dropdown-option":!0},_),[z(()=>f(`div`,e(g,p),[(l(),j(`div`,{class:A([`${i}-dropdown-option-body__prefix`,a&&`${i}-dropdown-option-body__prefix--show-icon`])},[z(()=>[c?c(n):b(n.icon)])],2)),(l(),j(`div`,{"data-dropdown-option":!0,class:A(`${i}-dropdown-option-body__label`)},[s?(l(),j(B,{key:0},[z(()=>s(n))],64)):(l(),j(B,{key:1},[z(()=>b(n[this.labelField]??n.title))],64))],2)),(l(),j(`div`,{"data-dropdown-option":!0,class:A([`${i}-dropdown-option-body__suffix`,o&&`${i}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(l(),M(et,{key:0},{_:1,default:k(()=>(l(),M(U)))})):z(()=>null)],2))])),this.hasSubmenu?(l(),M(de,{key:0},{default:()=>[(l(),M(se,null,{default:()=>(l(),j(`div`,{class:A(`${i}-dropdown-offset-container`)},[(l(),M(ce,{show:this.mergedShowSubmenu,placement:this.placement,to:m&&this.popoverBody||void 0,teleportDisabled:!m},{default:()=>(l(),j(`div`,{class:A(`${i}-dropdown-menu-wrapper`)},[t?(l(),M(C,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>h},1032,[`onBeforeEnter`,`onAfterEnter`])):(l(),j(B,{key:1},[z(()=>h)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):z(()=>null)],16));return u?u({node:v,option:n}):v}}),rt=a({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=h(G),{renderLabelRef:n,labelFieldRef:r,nodePropsRef:i,renderOptionRef:a}=h(K);return{labelField:r,showIcon:e,hasSubmenu:t,renderLabel:n,nodeProps:i,renderOption:a}},render(){let{clsPrefix:t,hasSubmenu:n,showIcon:r,nodeProps:i,renderLabel:a,renderOption:o}=this,{rawNode:s}=this.tmNode,c=(l(),j(`div`,e({class:`${t}-dropdown-option`},i?.(s)),[m(`div`,{class:A(`${t}-dropdown-option-body ${t}-dropdown-option-body--group`)},[m(`div`,{"data-dropdown-option":!0,class:A([`${t}-dropdown-option-body__prefix`,r&&`${t}-dropdown-option-body__prefix--show-icon`])},[z(()=>b(s.icon))],2),m(`div`,{class:A(`${t}-dropdown-option-body__label`),"data-dropdown-option":!0},[a?(l(),j(B,{key:0},[z(()=>a(s))],64)):(l(),j(B,{key:1},[z(()=>b(s.title??s[this.labelField]))],64))],2),m(`div`,{class:A([`${t}-dropdown-option-body__suffix`,n&&`${t}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return o?o({node:c,option:s}):c}}),it=a({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:e,parentKey:t,clsPrefix:n}=this,{children:r}=e;return l(),j(B,null,[(l(),M(rt,{clsPrefix:n,tmNode:e,key:e.key},null,8,[`clsPrefix`,`tmNode`])),z(()=>r?.map(e=>{let{rawNode:r}=e;return r.show===!1?null:X(r)?f(J,{clsPrefix:n,key:e.key}):e.isGroup?(ee(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(l(),M(Q,{clsPrefix:n,tmNode:e,parentKey:t,key:e.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),at=a({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return f(`div`,t,[e?.()])}}),$=a({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(e){let{renderIconRef:t,childrenFieldRef:n}=h(K);S(G,{showIconRef:r(()=>{let n=t.value;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>n?n(e):e.icon);let{rawNode:t}=e;return n?n(t):t.icon})}),hasSubmenuRef:r(()=>{let{value:t}=n;return e.tmNodes.some(e=>{if(e.isGroup)return e.children?.some(({rawNode:e})=>Y(e,t));let{rawNode:n}=e;return Y(n,t)})})});let i=N(null);return S(ne,null),S(u,null),S(d,i),{bodyRef:i}},render(){let{parentKey:e,clsPrefix:t,scrollable:n}=this,r=this.tmNodes.map(r=>{let{rawNode:i}=r;return i.show===!1?null:i.type===`render`?(l(),M(at,{tmNode:r,key:r.key},null,8,[`tmNode`])):X(i)?(l(),M(J,{clsPrefix:t,key:r.key},null,8,[`clsPrefix`])):i.type===`group`?(l(),M(it,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(l(),M(Q,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key,props:i.props,scrollable:n},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return l(),j(`div`,{class:A([`${t}-dropdown-menu`,n&&`${t}-dropdown-menu--scrollable`]),ref:`bodyRef`},[n?(l(),M(ae,{key:0,contentClass:`${t}-dropdown-menu__content`},{default:()=>r},1032,[`contentClass`])):(l(),j(B,{key:1},[z(()=>r)],64)),this.showArrow?(l(),j(B,{key:2},[z(()=>oe({clsPrefix:t,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):z(()=>null)],2)}}),ot=T(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[x(),T(`dropdown-option`,`
 position: relative;
 `,[I(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[I(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),T(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[I(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),O(`disabled`,[E(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),I(`&::before`,`background-color: var(--n-option-color-hover);`)]),E(`active`,`
 color: var(--n-option-text-color-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),I(`&::before`,`background-color: var(--n-option-color-active);`)]),E(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[R(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),E(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),E(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[R(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[E(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),R(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[E(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),T(`icon`,`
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
 `,[E(`has-submenu`,`
 width: var(--n-option-icon-suffix-width);
 `),T(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),T(`dropdown-menu`,`pointer-events: all;`)]),T(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),T(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),T(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),I(`>`,[T(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),O(`scrollable`,`
 padding: var(--n-padding);
 `),E(`scrollable`,[R(`content`,`
 padding: var(--n-padding);
 `)])]),st={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},ct=Object.keys(H),lt={...H,...st,...D.props},ut=a({name:`Dropdown`,inheritAttrs:!1,props:lt,setup(e){let t=N(!1),i=tt(L(e,`show`),t),a=r(()=>{let{keyField:t,childrenField:n}=e;return ue(e.options,{getKey(e){return e[t]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),o=r(()=>a.value.treeNodes),s=N(null),l=N(null),u=N(null),d=r(()=>s.value??l.value??u.value??null),f=r(()=>a.value.getPath(d.value).keyPath),m=r(()=>a.value.getPath(e.value).keyPath);nt({keydown:{ArrowUp:{prevent:!0,handler:function(){E(`up`)}},ArrowRight:{prevent:!0,handler:function(){E(`right`)}},ArrowDown:{prevent:!0,handler:function(){E(`down`)}},ArrowLeft:{prevent:!0,handler:function(){E(`left`)}},Enter:{prevent:!0,handler:function(){let e=T();e?.isLeaf&&i.value&&(x(e.key,e.rawNode),C(!1))}},Escape:function(){C(!1)}}},c(()=>e.keyboard&&i.value));let{mergedClsPrefixRef:h,inlineThemeDisabled:_,mergedComponentPropsRef:v}=n(e),y=r(()=>e.size||v?.value?.Dropdown?.size||`medium`),b=D(`Dropdown`,`-dropdown`,ot,p,e,h);S(K,{labelFieldRef:L(e,`labelField`),childrenFieldRef:L(e,`childrenField`),renderLabelRef:L(e,`renderLabel`),renderIconRef:L(e,`renderIcon`),hoverKeyRef:s,keyboardKeyRef:l,lastToggledSubmenuKeyRef:u,pendingKeyPathRef:f,activeKeyPathRef:m,animatedRef:L(e,`animated`),mergedShowRef:i,nodePropsRef:L(e,`nodeProps`),renderOptionRef:L(e,`renderOption`),menuPropsRef:L(e,`menuProps`),doSelect:x,doUpdateShow:C}),P(i,t=>{!e.animated&&!t&&w()});function x(t,n){let{onSelect:r}=e;r&&g(r,t,n)}function C(n){let{"onUpdate:show":r,onUpdateShow:i}=e;r&&g(r,n),i&&g(i,n),t.value=n}function w(){s.value=null,l.value=null,u.value=null}function T(){let{value:e}=a,{value:t}=d;return!e||t===null?null:e.getNode(t)??null}function E(e){let{value:t}=d,{value:{getFirstAvailableNode:n}}=a,r=null;if(t===null){let e=n();e!==null&&(r=e.key)}else{let t=T();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(r=n.key)}}r!==null&&(s.value=null,l.value=r)}let O=r(()=>{let{inverted:t}=e,n=y.value,{common:{cubicBezierEaseInOut:r},self:i}=b.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[F(`optionIconSuffixWidth`,n)]:l,[F(`optionSuffixWidth`,n)]:u,[F(`optionIconPrefixWidth`,n)]:d,[F(`optionPrefixWidth`,n)]:f,[F(`fontSize`,n)]:p,[F(`optionHeight`,n)]:m,[F(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return t?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),k=_?ie(`dropdown`,r(()=>`${y.value[0]}${e.inverted?`i`:``}`),O,e):void 0;return{mergedClsPrefix:h,mergedTheme:b,mergedSize:y,tmNodes:o,mergedShow:i,handleAfterLeave:()=>{e.animated&&w()},doUpdateShow:C,cssVars:_?void 0:O,themeClass:k?.themeClass,onRender:k?.onRender}},render(){let t=(t,n,r,i,a)=>{let{mergedClsPrefix:o,menuProps:s}=this;this.onRender?.();let c=s?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},l={ref:W(n),class:[t,`${o}-dropdown`,`${o}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:o,tmNodes:this.tmNodes,style:[...r,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:i,onMouseleave:a};return f($,e(this.$attrs,l,c))},{mergedTheme:n}=this,r={show:this.mergedShow,theme:n.peers.Popover,themeOverrides:n.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:t,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return l(),M(le,o(this.$props,ct,r),{_:1,trigger:k(()=>this.$slots.default?.())},16)}});export{W as n,U as r,ut as t};