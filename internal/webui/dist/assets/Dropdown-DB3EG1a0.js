import{$r as e,An as t,Ar as n,Br as r,Dn as i,Er as a,Gt as o,It as s,Jr as c,Jt as l,Kt as u,Nr as d,P as f,Qr as p,Rr as m,Ut as h,Vr as g,Vt as _,Wr as v,X as y,Yt as b,Z as x,_n as S,cr as C,dr as w,fi as T,fr as E,gi as D,gn as O,hn as ee,jr as k,kr as A,lr as j,mi as M,mr as N,nn as te,pi as ne,pr as P,qr as re,qt as F,si as I,tn as L,vr as R,wn as ie,yn as z,yt as ae,zt as B}from"./index-IjNlcflk.js";import{a as oe,h as V,i as H,l as se,o as ce,r as le,t as ue,u as de}from"./create-D0HPWhuv.js";import{t as et}from"./Icon-BFyr7ZnE.js";import{a as tt}from"./text-C8bymGkG.js";function nt(e={},t){let n=T({ctrl:!1,command:!1,win:!1,shift:!1,tab:!1}),{keydown:r,keyup:i}=e,a=e=>{switch(e.key){case`Control`:n.ctrl=!0;break;case`Meta`:n.command=!0,n.win=!0;break;case`Shift`:n.shift=!0;break;case`Tab`:n.tab=!0}r!==void 0&&Object.keys(r).forEach(t=>{if(t!==e.key)return;let n=r[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},s=e=>{switch(e.key){case`Control`:n.ctrl=!1;break;case`Meta`:n.command=!1,n.win=!1;break;case`Shift`:n.shift=!1;break;case`Tab`:n.tab=!1}i!==void 0&&Object.keys(i).forEach(t=>{if(t!==e.key)return;let n=i[t];if(typeof n==`function`)n(e);else{let{stop:t=!1,prevent:r=!1}=n;t&&e.stopPropagation(),r&&e.preventDefault(),n.handler(e)}})},l=()=>{(t===void 0||t.value)&&(u(`keydown`,document,a),u(`keyup`,document,s)),t!==void 0&&I(t,e=>{e?(u(`keydown`,document,a),u(`keyup`,document,s)):(o(`keydown`,document,a),o(`keyup`,document,s))})};return _()?(re(l),c(()=>{(t===void 0||t.value)&&(o(`keydown`,document,a),o(`keyup`,document,s))})):l(),ne(n)}var U=m({name:`ChevronRight`,render(){return(()=>{let e=ee(`6ab04425f4fcb756`);return e[0]||=n(`svg`,{viewBox:`0 0 16 16`,fill:`none`,xmlns:`http://www.w3.org/2000/svg`},[n(`path`,{d:`M5.64645 3.14645C5.45118 3.34171 5.45118 3.65829 5.64645 3.85355L9.79289 8L5.64645 12.1464C5.45118 12.3417 5.45118 12.6583 5.64645 12.8536C5.84171 13.0488 6.15829 13.0488 6.35355 12.8536L10.8536 8.35355C11.0488 8.15829 11.0488 7.84171 10.8536 7.64645L6.35355 3.14645C6.15829 2.95118 5.84171 2.95118 5.64645 3.14645Z`,fill:`currentColor`})],-1)})()}});function W(e){return t=>{e.value=t?t.$el:null}}var G=i(`n-dropdown-menu`),K=i(`n-dropdown`),q=i(`n-dropdown-option`),J=m({name:`DropdownDivider`,props:{clsPrefix:{type:String,required:!0}},render(){return p(),d(`div`,{class:O(`${this.clsPrefix}-dropdown-divider`)},null,2)}});function Y(e,t){return e.type===`submenu`||e.type===void 0&&e[t]!==void 0}function X(e){return e.type===`divider`}function rt(e,t,n){if(!t)return e;let r=M(e.value),i=null;return I(e,e=>{i!==null&&window.clearTimeout(i),e===!0?n&&!n.value?r.value=!0:i=window.setTimeout(()=>{r.value=!0},t):r.value=!1}),r}var Z=m({name:`DropdownOption`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null},placement:{type:String,default:`right-start`},props:Object,scrollable:Boolean},setup(t){let n=g(K),{hoverKeyRef:r,keyboardKeyRef:i,lastToggledSubmenuKeyRef:a,pendingKeyPathRef:o,activeKeyPathRef:s,animatedRef:c,mergedShowRef:l,renderLabelRef:u,renderIconRef:d,labelFieldRef:f,childrenFieldRef:p,renderOptionRef:m,nodePropsRef:_,menuPropsRef:v}=n,y=g(q,null),b=g(G),x=g(F),S=A(()=>t.tmNode.rawNode),C=A(()=>{let{value:e}=p;return Y(t.tmNode.rawNode,e)}),w=A(()=>{let{disabled:e}=t.tmNode;return e}),T=rt(A(()=>{if(!C.value)return!1;let{key:e,disabled:n}=t.tmNode;if(n)return!1;let{value:s}=r,{value:c}=i,{value:l}=a,{value:u}=o;return s===null?c===null?l!==null&&u.includes(e):u.includes(e)&&u[u.length-1]!==e:u.includes(e)}),300,A(()=>i.value===null&&!c.value)),E=A(()=>!!y?.enteringSubmenuRef.value),D=M(!1);e(q,{enteringSubmenuRef:D});function O(){let{parentKey:e,tmNode:n}=t;n.disabled||l.value&&(a.value=e,i.value=null,r.value=n.key)}return{labelField:f,renderLabel:u,renderIcon:d,siblingHasIcon:b.showIconRef,siblingHasSubmenu:b.hasSubmenuRef,menuProps:v,popoverBody:x,animated:c,mergedShowSubmenu:A(()=>T.value&&!E.value),rawNode:S,hasSubmenu:C,pending:h(()=>{let{value:e}=o,{key:n}=t.tmNode;return e.includes(n)}),childActive:h(()=>{let{value:e}=s,{key:n}=t.tmNode,r=e.findIndex(e=>n===e);return r!==-1&&r<e.length-1}),active:h(()=>{let{value:e}=s,{key:n}=t.tmNode,r=e.findIndex(e=>n===e);return r!==-1&&r===e.length-1}),mergedDisabled:w,renderOption:m,nodeProps:_,handleClick:function(){let{value:e}=C,{tmNode:r}=t;l.value&&!e&&!r.disabled&&(n.doSelect(r.key,r.rawNode),n.doUpdateShow(!1))},handleMouseMove:function(){let{tmNode:e}=t;e.disabled||l.value&&r.value!==e.key&&O()},handleMouseEnter:O,handleMouseLeave:function(e){if(t.tmNode.disabled||!l.value)return;let{relatedTarget:n}=e;n&&!V({target:n},`dropdownOption`)&&!V({target:n},`scrollbarRail`)&&(r.value=null)},handleSubmenuBeforeEnter:function(){D.value=!0},handleSubmenuAfterEnter:function(){D.value=!1}}},render(){let{animated:e,rawNode:t,mergedShowSubmenu:n,clsPrefix:i,siblingHasIcon:o,siblingHasSubmenu:s,renderLabel:c,renderIcon:l,renderOption:u,nodeProps:f,props:m,scrollable:h}=this,g=null;if(n){let e=this.menuProps?.(t,t.children);g=(p(),k($,v({key:1},e,{clsPrefix:i,scrollable:this.scrollable,tmNodes:this.tmNode.children,parentKey:this.tmNode.key}),null,16,[`clsPrefix`,`scrollable`,`tmNodes`,`parentKey`]))}let _={class:[`${i}-dropdown-option-body`,this.pending&&`${i}-dropdown-option-body--pending`,this.active&&`${i}-dropdown-option-body--active`,this.childActive&&`${i}-dropdown-option-body--child-active`,this.mergedDisabled&&`${i}-dropdown-option-body--disabled`],onMousemove:this.handleMouseMove,onMouseenter:this.handleMouseEnter,onMouseleave:this.handleMouseLeave,onClick:this.handleClick},y=f?.(t),b=(p(),d(`div`,v({class:[`${i}-dropdown-option`,y?.class],"data-dropdown-option":!0},y),[z(()=>r(`div`,v(_,m),[(p(),d(`div`,{class:O([`${i}-dropdown-option-body__prefix`,o&&`${i}-dropdown-option-body__prefix--show-icon`])},[z(()=>[l?l(t):x(t.icon)])],2)),(p(),d(`div`,{"data-dropdown-option":!0,class:O(`${i}-dropdown-option-body__label`)},[c?(p(),d(a,{key:0},[z(()=>c(t))],64)):(p(),d(a,{key:1},[z(()=>x(t[this.labelField]??t.title))],64))],2)),(p(),d(`div`,{"data-dropdown-option":!0,class:O([`${i}-dropdown-option-body__suffix`,s&&`${i}-dropdown-option-body__suffix--has-submenu`])},[this.hasSubmenu?(p(),k(et,{key:0},{_:1,default:S(()=>(p(),k(U)))})):z(()=>null)],2))])),this.hasSubmenu?(p(),k(de,{key:0},{default:()=>[(p(),k(se,null,{default:()=>(p(),d(`div`,{class:O(`${i}-dropdown-offset-container`)},[(p(),k(ce,{show:this.mergedShowSubmenu,placement:this.placement,to:h&&this.popoverBody||void 0,teleportDisabled:!h},{default:()=>(p(),d(`div`,{class:O(`${i}-dropdown-menu-wrapper`)},[e?(p(),k(R,{key:0,onBeforeEnter:this.handleSubmenuBeforeEnter,onAfterEnter:this.handleSubmenuAfterEnter,name:`fade-in-scale-up-transition`,appear:!0},{default:()=>g},1032,[`onBeforeEnter`,`onAfterEnter`])):(p(),d(a,{key:1},[z(()=>g)],64))],2))},1032,[`show`,`placement`,`to`,`teleportDisabled`]))],2))},1024))]},1024)):z(()=>null)],16));return u?u({node:b,option:t}):b}}),it=m({name:`DropdownGroupHeader`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0}},setup(){let{showIconRef:e,hasSubmenuRef:t}=g(G),{renderLabelRef:n,labelFieldRef:r,nodePropsRef:i,renderOptionRef:a}=g(K);return{labelField:r,showIcon:e,hasSubmenu:t,renderLabel:n,nodeProps:i,renderOption:a}},render(){let{clsPrefix:e,hasSubmenu:t,showIcon:r,nodeProps:i,renderLabel:o,renderOption:s}=this,{rawNode:c}=this.tmNode,l=(p(),d(`div`,v({class:`${e}-dropdown-option`},i?.(c)),[n(`div`,{class:O(`${e}-dropdown-option-body ${e}-dropdown-option-body--group`)},[n(`div`,{"data-dropdown-option":!0,class:O([`${e}-dropdown-option-body__prefix`,r&&`${e}-dropdown-option-body__prefix--show-icon`])},[z(()=>x(c.icon))],2),n(`div`,{class:O(`${e}-dropdown-option-body__label`),"data-dropdown-option":!0},[o?(p(),d(a,{key:0},[z(()=>o(c))],64)):(p(),d(a,{key:1},[z(()=>x(c.title??c[this.labelField]))],64))],2),n(`div`,{class:O([`${e}-dropdown-option-body__suffix`,t&&`${e}-dropdown-option-body__suffix--has-submenu`]),"data-dropdown-option":!0},null,2)],2)],16));return s?s({node:l,option:c}):l}}),Q=m({name:`NDropdownGroup`,props:{clsPrefix:{type:String,required:!0},tmNode:{type:Object,required:!0},parentKey:{type:[String,Number],default:null}},render(){let{tmNode:e,parentKey:n,clsPrefix:i}=this,{children:o}=e;return p(),d(a,null,[(p(),k(it,{clsPrefix:i,tmNode:e,key:e.key},null,8,[`clsPrefix`,`tmNode`])),z(()=>o?.map(e=>{let{rawNode:a}=e;return a.show===!1?null:X(a)?r(J,{clsPrefix:i,key:e.key}):e.isGroup?(t(`dropdown`,"`group` node is not allowed to be put in `group` node."),null):(p(),k(Z,{clsPrefix:i,tmNode:e,parentKey:n,key:e.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`]))}))],64)}}),at=m({name:`DropdownRenderOption`,props:{tmNode:{type:Object,required:!0}},render(){let{rawNode:{render:e,props:t}}=this.tmNode;return r(`div`,t,[e?.()])}}),$=m({name:`DropdownMenu`,props:{scrollable:Boolean,showArrow:Boolean,arrowStyle:[String,Object],clsPrefix:{type:String,required:!0},tmNodes:{type:Array,default:()=>[]},parentKey:{type:[String,Number],default:null}},setup(t){let{renderIconRef:n,childrenFieldRef:r}=g(K);e(G,{showIconRef:A(()=>{let e=n.value;return t.tmNodes.some(t=>{if(t.isGroup)return t.children?.some(({rawNode:t})=>e?e(t):t.icon);let{rawNode:n}=t;return e?e(n):n.icon})}),hasSubmenuRef:A(()=>{let{value:e}=r;return t.tmNodes.some(t=>{if(t.isGroup)return t.children?.some(({rawNode:t})=>Y(t,e));let{rawNode:n}=t;return Y(n,e)})})});let i=M(null);return e(l,null),e(b,null),e(F,i),{bodyRef:i}},render(){let{parentKey:e,clsPrefix:t,scrollable:n}=this,r=this.tmNodes.map(r=>{let{rawNode:i}=r;return i.show===!1?null:i.type===`render`?(p(),k(at,{tmNode:r,key:r.key},null,8,[`tmNode`])):X(i)?(p(),k(J,{clsPrefix:t,key:r.key},null,8,[`clsPrefix`])):i.type===`group`?(p(),k(Q,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key},null,8,[`clsPrefix`,`tmNode`,`parentKey`])):(p(),k(Z,{clsPrefix:t,tmNode:r,parentKey:e,key:r.key,props:i.props,scrollable:n},null,8,[`clsPrefix`,`tmNode`,`parentKey`,`props`,`scrollable`]))});return p(),d(`div`,{class:O([`${t}-dropdown-menu`,n&&`${t}-dropdown-menu--scrollable`]),ref:`bodyRef`},[n?(p(),k(ae,{key:0,contentClass:`${t}-dropdown-menu__content`},{default:()=>r},1032,[`contentClass`])):(p(),d(a,{key:1},[z(()=>r)],64)),this.showArrow?(p(),d(a,{key:2},[z(()=>oe({clsPrefix:t,arrowStyle:this.arrowStyle,arrowClass:void 0,arrowWrapperClass:void 0,arrowWrapperStyle:void 0}))],64)):z(()=>null)],2)}}),ot=j(`dropdown-menu`,`
 transform-origin: var(--v-transform-origin);
 background-color: var(--n-color);
 border-radius: var(--n-border-radius);
 box-shadow: var(--n-box-shadow);
 position: relative;
 transition:
 background-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
`,[y(),j(`dropdown-option`,`
 position: relative;
 `,[C(`a`,`
 text-decoration: none;
 color: inherit;
 outline: none;
 `,[C(`&::before`,`
 content: "";
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 `)]),j(`dropdown-option-body`,`
 display: flex;
 cursor: pointer;
 position: relative;
 height: var(--n-option-height);
 line-height: var(--n-option-height);
 font-size: var(--n-font-size);
 color: var(--n-option-text-color);
 transition: color .3s var(--n-bezier);
 `,[C(`&::before`,`
 content: "";
 position: absolute;
 top: 0;
 bottom: 0;
 left: 4px;
 right: 4px;
 transition: background-color .3s var(--n-bezier);
 border-radius: var(--n-border-radius);
 `),P(`disabled`,[E(`pending`,`
 color: var(--n-option-text-color-hover);
 `,[w(`prefix, suffix`,`
 color: var(--n-option-text-color-hover);
 `),C(`&::before`,`background-color: var(--n-option-color-hover);`)]),E(`active`,`
 color: var(--n-option-text-color-active);
 `,[w(`prefix, suffix`,`
 color: var(--n-option-text-color-active);
 `),C(`&::before`,`background-color: var(--n-option-color-active);`)]),E(`child-active`,`
 color: var(--n-option-text-color-child-active);
 `,[w(`prefix, suffix`,`
 color: var(--n-option-text-color-child-active);
 `)])]),E(`disabled`,`
 cursor: not-allowed;
 opacity: var(--n-option-opacity-disabled);
 `),E(`group`,`
 font-size: calc(var(--n-font-size) - 1px);
 color: var(--n-group-header-text-color);
 `,[w(`prefix`,`
 width: calc(var(--n-option-prefix-width) / 2);
 `,[E(`show-icon`,`
 width: calc(var(--n-option-icon-prefix-width) / 2);
 `)])]),w(`prefix`,`
 width: var(--n-option-prefix-width);
 display: flex;
 justify-content: center;
 align-items: center;
 color: var(--n-prefix-color);
 transition: color .3s var(--n-bezier);
 z-index: 1;
 `,[E(`show-icon`,`
 width: var(--n-option-icon-prefix-width);
 `),j(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),w(`label`,`
 white-space: nowrap;
 flex: 1;
 z-index: 1;
 `),w(`suffix`,`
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
 `),j(`icon`,`
 font-size: var(--n-option-icon-size);
 `)]),j(`dropdown-menu`,`pointer-events: all;`)]),j(`dropdown-offset-container`,`
 pointer-events: none;
 position: absolute;
 left: 0;
 right: 0;
 top: -4px;
 bottom: -4px;
 `)]),j(`dropdown-divider`,`
 transition: background-color .3s var(--n-bezier);
 background-color: var(--n-divider-color);
 height: 1px;
 margin: 4px 0;
 `),j(`dropdown-menu-wrapper`,`
 transform-origin: var(--v-transform-origin);
 width: fit-content;
 `),C(`>`,[j(`scrollbar`,`
 height: inherit;
 max-height: inherit;
 `)]),P(`scrollable`,`
 padding: var(--n-padding);
 `),E(`scrollable`,[w(`content`,`
 padding: var(--n-padding);
 `)])]),st={animated:{type:Boolean,default:!0},keyboard:{type:Boolean,default:!0},size:String,inverted:Boolean,placement:{type:String,default:`bottom`},onSelect:[Function,Array],options:{type:Array,default:()=>[]},menuProps:Function,showArrow:Boolean,renderLabel:Function,renderIcon:Function,renderOption:Function,nodeProps:Function,labelField:{type:String,default:`label`},keyField:{type:String,default:`key`},childrenField:{type:String,default:`children`},value:[String,Number]},ct=Object.keys(H),lt={...H,...st,...L.props},ut=m({name:`Dropdown`,inheritAttrs:!1,props:lt,setup(t){let n=M(!1),r=tt(D(t,`show`),n),i=A(()=>{let{keyField:e,childrenField:n}=t;return ue(t.options,{getKey(t){return t[e]},getDisabled(e){return e.disabled===!0},getIgnored(e){return e.type===`divider`||e.type===`render`},getChildren(e){return e[n]}})}),a=A(()=>i.value.treeNodes),o=M(null),s=M(null),c=M(null),l=A(()=>o.value??s.value??c.value??null),u=A(()=>i.value.getPath(l.value).keyPath),d=A(()=>i.value.getPath(t.value).keyPath);nt({keydown:{ArrowUp:{prevent:!0,handler:function(){C(`up`)}},ArrowRight:{prevent:!0,handler:function(){C(`right`)}},ArrowDown:{prevent:!0,handler:function(){C(`down`)}},ArrowLeft:{prevent:!0,handler:function(){C(`left`)}},Enter:{prevent:!0,handler:function(){let e=S();e?.isLeaf&&r.value&&(y(e.key,e.rawNode),b(!1))}},Escape:function(){b(!1)}}},h(()=>t.keyboard&&r.value));let{mergedClsPrefixRef:p,inlineThemeDisabled:m,mergedComponentPropsRef:g}=ie(t),_=A(()=>t.size||g?.value?.Dropdown?.size||`medium`),v=L(`Dropdown`,`-dropdown`,ot,f,t,p);e(K,{labelFieldRef:D(t,`labelField`),childrenFieldRef:D(t,`childrenField`),renderLabelRef:D(t,`renderLabel`),renderIconRef:D(t,`renderIcon`),hoverKeyRef:o,keyboardKeyRef:s,lastToggledSubmenuKeyRef:c,pendingKeyPathRef:u,activeKeyPathRef:d,animatedRef:D(t,`animated`),mergedShowRef:r,nodePropsRef:D(t,`nodeProps`),renderOptionRef:D(t,`renderOption`),menuPropsRef:D(t,`menuProps`),doSelect:y,doUpdateShow:b}),I(r,e=>{!t.animated&&!e&&x()});function y(e,n){let{onSelect:r}=t;r&&B(r,e,n)}function b(e){let{"onUpdate:show":r,onUpdateShow:i}=t;r&&B(r,e),i&&B(i,e),n.value=e}function x(){o.value=null,s.value=null,c.value=null}function S(){let{value:e}=i,{value:t}=l;return!e||t===null?null:e.getNode(t)??null}function C(e){let{value:t}=l,{value:{getFirstAvailableNode:n}}=i,r=null;if(t===null){let e=n();e!==null&&(r=e.key)}else{let t=S();if(t){let n;switch(e){case`down`:n=t.getNext();break;case`up`:n=t.getPrev();break;case`right`:n=t.getChild();break;case`left`:n=t.getParent()}n&&(r=n.key)}}r!==null&&(o.value=null,s.value=r)}let w=A(()=>{let{inverted:e}=t,n=_.value,{common:{cubicBezierEaseInOut:r},self:i}=v.value,{padding:a,dividerColor:o,borderRadius:s,optionOpacityDisabled:c,[N(`optionIconSuffixWidth`,n)]:l,[N(`optionSuffixWidth`,n)]:u,[N(`optionIconPrefixWidth`,n)]:d,[N(`optionPrefixWidth`,n)]:f,[N(`fontSize`,n)]:p,[N(`optionHeight`,n)]:m,[N(`optionIconSize`,n)]:h}=i,g={"--n-bezier":r,"--n-font-size":p,"--n-padding":a,"--n-border-radius":s,"--n-option-height":m,"--n-option-prefix-width":f,"--n-option-icon-prefix-width":d,"--n-option-suffix-width":u,"--n-option-icon-suffix-width":l,"--n-option-icon-size":h,"--n-divider-color":o,"--n-option-opacity-disabled":c};return e?(g[`--n-color`]=i.colorInverted,g[`--n-option-color-hover`]=i.optionColorHoverInverted,g[`--n-option-color-active`]=i.optionColorActiveInverted,g[`--n-option-text-color`]=i.optionTextColorInverted,g[`--n-option-text-color-hover`]=i.optionTextColorHoverInverted,g[`--n-option-text-color-active`]=i.optionTextColorActiveInverted,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActiveInverted,g[`--n-prefix-color`]=i.prefixColorInverted,g[`--n-suffix-color`]=i.suffixColorInverted,g[`--n-group-header-text-color`]=i.groupHeaderTextColorInverted):(g[`--n-color`]=i.color,g[`--n-option-color-hover`]=i.optionColorHover,g[`--n-option-color-active`]=i.optionColorActive,g[`--n-option-text-color`]=i.optionTextColor,g[`--n-option-text-color-hover`]=i.optionTextColorHover,g[`--n-option-text-color-active`]=i.optionTextColorActive,g[`--n-option-text-color-child-active`]=i.optionTextColorChildActive,g[`--n-prefix-color`]=i.prefixColor,g[`--n-suffix-color`]=i.suffixColor,g[`--n-group-header-text-color`]=i.groupHeaderTextColor),g}),T=m?te(`dropdown`,A(()=>`${_.value[0]}${t.inverted?`i`:``}`),w,t):void 0;return{mergedClsPrefix:p,mergedTheme:v,mergedSize:_,tmNodes:a,mergedShow:r,handleAfterLeave:()=>{t.animated&&x()},doUpdateShow:b,cssVars:m?void 0:w,themeClass:T?.themeClass,onRender:T?.onRender}},render(){let e=(e,t,n,i,a)=>{let{mergedClsPrefix:o,menuProps:s}=this;this.onRender?.();let c=s?.(void 0,this.tmNodes.map(e=>e.rawNode))||{},l={ref:W(t),class:[e,`${o}-dropdown`,`${o}-dropdown--${this.mergedSize}-size`,this.themeClass],clsPrefix:o,tmNodes:this.tmNodes,style:[...n,this.cssVars],showArrow:this.showArrow,arrowStyle:this.arrowStyle,scrollable:this.scrollable,onMouseenter:i,onMouseleave:a};return r($,v(this.$attrs,l,c))},{mergedTheme:t}=this,n={show:this.mergedShow,theme:t.peers.Popover,themeOverrides:t.peerOverrides.Popover,internalOnAfterLeave:this.handleAfterLeave,internalRenderBody:e,onUpdateShow:this.doUpdateShow,"onUpdate:show":void 0};return p(),k(le,s(this.$props,ct,n),{_:1,trigger:S(()=>this.$slots.default?.())},16)}});export{W as n,U as r,ut as t};