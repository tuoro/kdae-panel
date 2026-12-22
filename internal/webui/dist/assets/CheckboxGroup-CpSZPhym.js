import{Ar as e,Cn as t,En as n,Fr as r,Gt as i,Ht as a,Ir as o,Mr as s,Nt as c,Or as l,Rt as u,Tr as d,U as f,Xr as p,Yr as m,at as h,cr as g,dr as _,en as v,hn as y,hr as b,in as x,kr as S,kt as C,li as w,mn as T,mr as E,nt as D,pi as O,pr as k,rt as A,sr as j,tn as M,ui as N,ur as P,vn as F,zr as I}from"./index-CJVBoRHA.js";import{o as L}from"./Space-wJiWkO6P.js";var R=()=>(()=>{let e=T(`75be776d8875fa17`);return e[0]||=S(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},[S(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})],-1)})(),z=()=>(()=>{let e=T(`c6eed899356c8404`);return e[0]||=S(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},[S(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})],-1)})(),B=j([g(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[_(`show-label`,`line-height: var(--n-label-line-height);`),j(`&:hover`,[g(`checkbox-box`,[P(`border`,`border: var(--n-border-checked);`)])]),j(`&:focus:not(:active)`,[g(`checkbox-box`,[P(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),_(`inside-table`,[g(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),_(`checked`,[g(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[g(`checkbox-icon`,[j(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),_(`indeterminate`,[g(`checkbox-box`,[g(`checkbox-icon`,[j(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),j(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),_(`checked, indeterminate`,[j(`&:focus:not(:active)`,[g(`checkbox-box`,[P(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),g(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[P(`border`,{border:`var(--n-border-checked)`})])]),_(`disabled`,{cursor:`not-allowed`},[_(`checked`,[g(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[P(`border`,{border:`var(--n-border-disabled-checked)`}),g(`checkbox-icon`,[j(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),g(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[P(`border`,`
 border: var(--n-border-disabled);
 `),g(`checkbox-icon`,[j(`.check-icon, .line-icon`,`
 fill: var(--n-check-mark-color-disabled);
 `)])]),P(`label`,`
 color: var(--n-text-color-disabled);
 `)]),g(`checkbox-box-wrapper`,`
 position: relative;
 width: var(--n-size);
 flex-shrink: 0;
 flex-grow: 0;
 user-select: none;
 -webkit-user-select: none;
 `),g(`checkbox-box`,`
 position: absolute;
 left: 0;
 top: 50%;
 transform: translateY(-50%);
 height: var(--n-size);
 width: var(--n-size);
 display: inline-block;
 box-sizing: border-box;
 border-radius: var(--n-border-radius);
 background-color: var(--n-color);
 transition: background-color 0.3s var(--n-bezier);
 `,[P(`border`,`
 transition:
 border-color .3s var(--n-bezier),
 box-shadow .3s var(--n-bezier);
 border-radius: inherit;
 position: absolute;
 left: 0;
 right: 0;
 top: 0;
 bottom: 0;
 border: var(--n-border);
 `),g(`checkbox-icon`,`
 display: flex;
 align-items: center;
 justify-content: center;
 position: absolute;
 left: 1px;
 right: 1px;
 top: 1px;
 bottom: 1px;
 `,[j(`.check-icon, .line-icon`,`
 width: 100%;
 fill: var(--n-check-mark-color);
 opacity: 0;
 transform: scale(0.5);
 transform-origin: center;
 transition:
 fill 0.3s var(--n-bezier),
 transform 0.3s var(--n-bezier),
 opacity 0.3s var(--n-bezier),
 border-color 0.3s var(--n-bezier);
 `),D({left:`1px`,top:`1px`})])]),P(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[j(`&:empty`,{display:`none`})])]),E(g(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),b(g(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),V=[`id`],H=[`tabindex`,`aria-checked`,`aria-labelledby`,`onKeyup`,`onKeydown`,`onClick`],U={...v.props,size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]},W=o({name:`Checkbox`,props:U,setup(e){let n=I(G,null),r=w(null),{mergedClsPrefixRef:i,inlineThemeDisabled:o,mergedRtlRef:s,mergedComponentPropsRef:c}=t(e),d=w(e.defaultChecked),p=N(e,`checked`),m=L(p,d),g=a(()=>{if(n){let t=n.valueSetRef.value;return t&&e.value!==void 0?t.has(e.value):!1}return m.value===e.checkedValue}),_=h(e,{mergedSize(t){let{size:r}=e;if(r!==void 0)return r;if(n){let{value:e}=n.mergedSizeRef;if(e!==void 0)return e}if(t){let{mergedSize:e}=t;if(e!==void 0)return e.value}return c?.value?.Checkbox?.size||`medium`},mergedDisabled(t){let{disabled:r}=e;if(r!==void 0)return r;if(n){if(n.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=n;if(e!==void 0&&t.value>=e&&!g.value)return!0;let{minRef:{value:r}}=n;if(r!==void 0&&t.value<=r&&g.value)return!0}return t?t.disabled.value:!1}}),{mergedDisabledRef:y,mergedSizeRef:b}=_,S=v(`Checkbox`,`-checkbox`,B,f,e,i);function T(t){if(n&&e.value!==void 0)n.toggleCheckbox(!g.value,e.value);else{let{onChange:n,"onUpdate:checked":r,onUpdateChecked:i}=e,{nTriggerFormInput:a,nTriggerFormChange:o}=_,s=g.value?e.uncheckedValue:e.checkedValue;r&&u(r,s,t),i&&u(i,s,t),n&&u(n,s,t),a(),o(),d.value=s}}let E={focus:()=>{r.value?.focus()},blur:()=>{r.value?.blur()}},D=C(`Checkbox`,s,i),O=l(()=>{let{value:e}=b,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:_,checkMarkColorDisabledChecked:v,colorDisabledChecked:y,borderDisabledChecked:x,labelPadding:C,labelLineHeight:w,labelFontWeight:T,[k(`fontSize`,e)]:E,[k(`size`,e)]:D}}=S.value;return{"--n-label-line-height":w,"--n-label-font-weight":T,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":x,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":y,"--n-text-color":g,"--n-text-color-disabled":_,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":v,"--n-font-size":E,"--n-label-padding":C}}),A=o?M(`checkbox`,l(()=>b.value[0]),O,e):void 0;return Object.assign(_,E,{rtlEnabled:D,selfRef:r,mergedClsPrefix:i,mergedDisabled:y,renderedChecked:g,mergedTheme:S,labelId:x(),handleClick:function(e){y.value||T(e)},handleKeyUp:function(e){if(!y.value)switch(e.key){case` `:case`Enter`:T(e)}},handleKeyDown:function(e){e.key===` `&&e.preventDefault()},cssVars:o?void 0:O,themeClass:A?.themeClass,onRender:A?.onRender})},render(){let{$slots:e,renderedChecked:t,mergedDisabled:n,indeterminate:a,privateInsideTable:o,cssVars:l,labelId:u,label:d,mergedClsPrefix:f,focusable:p,handleKeyUp:h,handleKeyDown:g,handleClick:_}=this;this.onRender?.();let v=c(e.default,e=>d||e?(m(),s(`span`,{key:1,class:y(`${f}-checkbox__label`),id:u},[F(()=>d||e)],10,V)):null);return(()=>{let e=T(`70be6e74cd27cb50`);return m(),s(`div`,{ref:`selfRef`,class:y([`${f}-checkbox`,this.themeClass,this.rtlEnabled&&`${f}-checkbox--rtl`,t&&`${f}-checkbox--checked`,n&&`${f}-checkbox--disabled`,a&&`${f}-checkbox--indeterminate`,o&&`${f}-checkbox--inside-table`,v&&`${f}-checkbox--show-label`]),tabindex:n||!p?void 0:0,role:`checkbox`,"aria-checked":a?`mixed`:t,"aria-labelledby":u,style:O(l),onKeyup:h,onKeydown:g,onClick:_,onMousedown:e[0]||=()=>{i(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},[S(`div`,{class:y(`${f}-checkbox-box-wrapper`)},[e[1]||=F(`\xA0`,-1),S(`div`,{class:y(`${f}-checkbox-box`)},[r(A,null,{default:()=>this.indeterminate?(m(),s(`div`,{key:`indeterminate`,class:y(`${f}-checkbox-icon`)},[F(()=>z())],2)):(m(),s(`div`,{key:`check`,class:y(`${f}-checkbox-icon`)},[F(()=>R())],2))},1024),S(`div`,{class:y(`${f}-checkbox-box__border`)},null,2)],2)],2),F(()=>v)],46,H)})()}}),G=n(`n-checkbox-group`),K=o({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,options:Array,labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(e){let{mergedClsPrefixRef:n}=t(e),r=h(e),{mergedSizeRef:i,mergedDisabledRef:a}=r,o=w(e.defaultValue),s=l(()=>e.value),c=L(s,o),d=l(()=>c.value?.length||0),f=l(()=>Array.isArray(c.value)?new Set(c.value):new Set);return p(G,{checkedCountRef:d,maxRef:N(e,`max`),minRef:N(e,`min`),valueSetRef:f,disabledRef:a,mergedSizeRef:i,toggleCheckbox:function(t,n){let{nTriggerFormInput:i,nTriggerFormChange:a}=r,{onChange:s,"onUpdate:value":l,onUpdateValue:d}=e;if(Array.isArray(c.value)){let e=Array.from(c.value),r=e.findIndex(e=>e===n);t?~r||(e.push(n),d&&u(d,e,{actionType:`check`,value:n}),l&&u(l,e,{actionType:`check`,value:n}),i(),a(),o.value=e,s&&u(s,e)):~r&&(e.splice(r,1),d&&u(d,e,{actionType:`uncheck`,value:n}),l&&u(l,e,{actionType:`uncheck`,value:n}),s&&u(s,e),o.value=e,i(),a())}else t?(d&&u(d,[n],{actionType:`check`,value:n}),l&&u(l,[n],{actionType:`check`,value:n}),s&&u(s,[n]),o.value=[n],i(),a()):(d&&u(d,[],{actionType:`uncheck`,value:n}),l&&u(l,[],{actionType:`uncheck`,value:n}),s&&u(s,[]),o.value=[],i(),a())}}),{mergedClsPrefix:n}},render(){let{options:t,labelField:n,valueField:r}=this.$props;return m(),s(`div`,{class:y(`${this.mergedClsPrefix}-checkbox-group`),role:`group`},[t?(m(),s(d,{key:0},[F(()=>t.map(t=>{let i=t[r];return m(),e(W,{key:i,value:i,disabled:t.disabled,label:t[n]},null,8,[`value`,`disabled`,`label`])}))],64)):(m(),s(d,{key:1},[F(()=>this.$slots.default?.())],64))],2)}});export{W as n,K as t};