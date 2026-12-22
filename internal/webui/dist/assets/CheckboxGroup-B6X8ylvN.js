import{Cn as e,Dr as t,En as n,Fr as r,Gt as i,Ht as a,Jr as o,Nt as s,Or as c,Pr as l,Rr as u,Rt as d,U as f,Yr as p,at as m,ci as h,cr as g,dr as _,en as v,fi as y,hn as b,hr as x,in as S,jr as C,kr as w,kt as T,li as E,mn as D,mr as O,nt as k,pr as A,rt as j,sr as M,tn as N,ur as P,vn as F,wr as I}from"./index-FdzrbFo7.js";import{o as L}from"./Space-CetriFxL.js";var R=()=>(()=>{let e=D(`75be776d8875fa17`);return e[0]||=c(`svg`,{viewBox:`0 0 64 64`,class:`check-icon`},[c(`path`,{d:`M50.42,16.76L22.34,39.45l-8.1-11.46c-1.12-1.58-3.3-1.96-4.88-0.84c-1.58,1.12-1.95,3.3-0.84,4.88l10.26,14.51  c0.56,0.79,1.42,1.31,2.38,1.45c0.16,0.02,0.32,0.03,0.48,0.03c0.8,0,1.57-0.27,2.2-0.78l30.99-25.03c1.5-1.21,1.74-3.42,0.52-4.92  C54.13,15.78,51.93,15.55,50.42,16.76z`})],-1)})(),z=()=>(()=>{let e=D(`c6eed899356c8404`);return e[0]||=c(`svg`,{viewBox:`0 0 100 100`,class:`line-icon`},[c(`path`,{d:`M80.2,55.5H21.4c-2.8,0-5.1-2.5-5.1-5.5l0,0c0-3,2.3-5.5,5.1-5.5h58.7c2.8,0,5.1,2.5,5.1,5.5l0,0C85.2,53.1,82.9,55.5,80.2,55.5z`})],-1)})(),B=M([g(`checkbox`,`
 font-size: var(--n-font-size);
 outline: none;
 cursor: pointer;
 display: inline-flex;
 flex-wrap: nowrap;
 align-items: flex-start;
 word-break: break-word;
 line-height: var(--n-size);
 --n-merged-color-table: var(--n-color-table);
 `,[_(`show-label`,`line-height: var(--n-label-line-height);`),M(`&:hover`,[g(`checkbox-box`,[P(`border`,`border: var(--n-border-checked);`)])]),M(`&:focus:not(:active)`,[g(`checkbox-box`,[P(`border`,`
 border: var(--n-border-focus);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),_(`inside-table`,[g(`checkbox-box`,`
 background-color: var(--n-merged-color-table);
 `)]),_(`checked`,[g(`checkbox-box`,`
 background-color: var(--n-color-checked);
 `,[g(`checkbox-icon`,[M(`.check-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),_(`indeterminate`,[g(`checkbox-box`,[g(`checkbox-icon`,[M(`.check-icon`,`
 opacity: 0;
 transform: scale(.5);
 `),M(`.line-icon`,`
 opacity: 1;
 transform: scale(1);
 `)])])]),_(`checked, indeterminate`,[M(`&:focus:not(:active)`,[g(`checkbox-box`,[P(`border`,`
 border: var(--n-border-checked);
 box-shadow: var(--n-box-shadow-focus);
 `)])]),g(`checkbox-box`,`
 background-color: var(--n-color-checked);
 border-left: 0;
 border-top: 0;
 `,[P(`border`,{border:`var(--n-border-checked)`})])]),_(`disabled`,{cursor:`not-allowed`},[_(`checked`,[g(`checkbox-box`,`
 background-color: var(--n-color-disabled-checked);
 `,[P(`border`,{border:`var(--n-border-disabled-checked)`}),g(`checkbox-icon`,[M(`.check-icon, .line-icon`,{fill:`var(--n-check-mark-color-disabled-checked)`})])])]),g(`checkbox-box`,`
 background-color: var(--n-color-disabled);
 `,[P(`border`,`
 border: var(--n-border-disabled);
 `),g(`checkbox-icon`,[M(`.check-icon, .line-icon`,`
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
 `,[M(`.check-icon, .line-icon`,`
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
 `),k({left:`1px`,top:`1px`})])]),P(`label`,`
 color: var(--n-text-color);
 transition: color .3s var(--n-bezier);
 user-select: none;
 -webkit-user-select: none;
 padding: var(--n-label-padding);
 font-weight: var(--n-label-font-weight);
 `,[M(`&:empty`,{display:`none`})])]),O(g(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-modal);
 `)),x(g(`checkbox`,`
 --n-merged-color-table: var(--n-color-table-popover);
 `))]),V=[`id`],H=[`tabindex`,`aria-checked`,`aria-labelledby`,`onKeyup`,`onKeydown`,`onClick`],U={...v.props,size:String,checked:{type:[Boolean,String,Number],default:void 0},defaultChecked:{type:[Boolean,String,Number],default:!1},value:[String,Number],disabled:{type:Boolean,default:void 0},indeterminate:Boolean,label:String,focusable:{type:Boolean,default:!0},checkedValue:{type:[Boolean,String,Number],default:!0},uncheckedValue:{type:[Boolean,String,Number],default:!1},"onUpdate:checked":[Function,Array],onUpdateChecked:[Function,Array],privateInsideTable:Boolean,onChange:[Function,Array]},W=r({name:`Checkbox`,props:U,setup(n){let r=u(G,null),i=h(null),{mergedClsPrefixRef:o,inlineThemeDisabled:s,mergedRtlRef:c,mergedComponentPropsRef:l}=e(n),p=h(n.defaultChecked),g=E(n,`checked`),_=L(g,p),y=a(()=>{if(r){let e=r.valueSetRef.value;return e&&n.value!==void 0?e.has(n.value):!1}return _.value===n.checkedValue}),b=m(n,{mergedSize(e){let{size:t}=n;if(t!==void 0)return t;if(r){let{value:e}=r.mergedSizeRef;if(e!==void 0)return e}if(e){let{mergedSize:t}=e;if(t!==void 0)return t.value}return l?.value?.Checkbox?.size||`medium`},mergedDisabled(e){let{disabled:t}=n;if(t!==void 0)return t;if(r){if(r.disabledRef.value)return!0;let{maxRef:{value:e},checkedCountRef:t}=r;if(e!==void 0&&t.value>=e&&!y.value)return!0;let{minRef:{value:n}}=r;if(n!==void 0&&t.value<=n&&y.value)return!0}return e?e.disabled.value:!1}}),{mergedDisabledRef:x,mergedSizeRef:C}=b,w=v(`Checkbox`,`-checkbox`,B,f,n,o);function D(e){if(r&&n.value!==void 0)r.toggleCheckbox(!y.value,n.value);else{let{onChange:t,"onUpdate:checked":r,onUpdateChecked:i}=n,{nTriggerFormInput:a,nTriggerFormChange:o}=b,s=y.value?n.uncheckedValue:n.checkedValue;r&&d(r,s,e),i&&d(i,s,e),t&&d(t,s,e),a(),o(),p.value=s}}let O={focus:()=>{i.value?.focus()},blur:()=>{i.value?.blur()}},k=T(`Checkbox`,c,o),j=t(()=>{let{value:e}=C,{common:{cubicBezierEaseInOut:t},self:{borderRadius:n,color:r,colorChecked:i,colorDisabled:a,colorTableHeader:o,colorTableHeaderModal:s,colorTableHeaderPopover:c,checkMarkColor:l,checkMarkColorDisabled:u,border:d,borderFocus:f,borderDisabled:p,borderChecked:m,boxShadowFocus:h,textColor:g,textColorDisabled:_,checkMarkColorDisabledChecked:v,colorDisabledChecked:y,borderDisabledChecked:b,labelPadding:x,labelLineHeight:S,labelFontWeight:T,[A(`fontSize`,e)]:E,[A(`size`,e)]:D}}=w.value;return{"--n-label-line-height":S,"--n-label-font-weight":T,"--n-size":D,"--n-bezier":t,"--n-border-radius":n,"--n-border":d,"--n-border-checked":m,"--n-border-focus":f,"--n-border-disabled":p,"--n-border-disabled-checked":b,"--n-box-shadow-focus":h,"--n-color":r,"--n-color-checked":i,"--n-color-table":o,"--n-color-table-modal":s,"--n-color-table-popover":c,"--n-color-disabled":a,"--n-color-disabled-checked":y,"--n-text-color":g,"--n-text-color-disabled":_,"--n-check-mark-color":l,"--n-check-mark-color-disabled":u,"--n-check-mark-color-disabled-checked":v,"--n-font-size":E,"--n-label-padding":x}}),M=s?N(`checkbox`,t(()=>C.value[0]),j,n):void 0;return Object.assign(b,O,{rtlEnabled:k,selfRef:i,mergedClsPrefix:o,mergedDisabled:x,renderedChecked:y,mergedTheme:w,labelId:S(),handleClick:function(e){x.value||D(e)},handleKeyUp:function(e){if(!x.value)switch(e.key){case` `:case`Enter`:D(e)}},handleKeyDown:function(e){e.key===` `&&e.preventDefault()},cssVars:s?void 0:j,themeClass:M?.themeClass,onRender:M?.onRender})},render(){let{$slots:e,renderedChecked:t,mergedDisabled:n,indeterminate:r,privateInsideTable:a,cssVars:u,labelId:d,label:f,mergedClsPrefix:p,focusable:m,handleKeyUp:h,handleKeyDown:g,handleClick:_}=this;this.onRender?.();let v=s(e.default,e=>f||e?(o(),C(`span`,{key:1,class:b(`${p}-checkbox__label`),id:d},[F(()=>f||e)],10,V)):null);return(()=>{let e=D(`70be6e74cd27cb50`);return o(),C(`div`,{ref:`selfRef`,class:b([`${p}-checkbox`,this.themeClass,this.rtlEnabled&&`${p}-checkbox--rtl`,t&&`${p}-checkbox--checked`,n&&`${p}-checkbox--disabled`,r&&`${p}-checkbox--indeterminate`,a&&`${p}-checkbox--inside-table`,v&&`${p}-checkbox--show-label`]),tabindex:n||!m?void 0:0,role:`checkbox`,"aria-checked":r?`mixed`:t,"aria-labelledby":d,style:y(u),onKeyup:h,onKeydown:g,onClick:_,onMousedown:e[0]||=()=>{i(`selectstart`,window,e=>{e.preventDefault()},{once:!0})}},[c(`div`,{class:b(`${p}-checkbox-box-wrapper`)},[e[1]||=F(`\xA0`,-1),c(`div`,{class:b(`${p}-checkbox-box`)},[l(j,null,{default:()=>this.indeterminate?(o(),C(`div`,{key:`indeterminate`,class:b(`${p}-checkbox-icon`)},[F(()=>z())],2)):(o(),C(`div`,{key:`check`,class:b(`${p}-checkbox-icon`)},[F(()=>R())],2))},1024),c(`div`,{class:b(`${p}-checkbox-box__border`)},null,2)],2)],2),F(()=>v)],46,H)})()}}),G=n(`n-checkbox-group`),K=r({name:`CheckboxGroup`,props:{min:Number,max:Number,size:String,options:Array,labelField:{type:String,default:`label`},valueField:{type:String,default:`value`},value:Array,defaultValue:{type:Array,default:null},disabled:{type:Boolean,default:void 0},"onUpdate:value":[Function,Array],onUpdateValue:[Function,Array],onChange:[Function,Array]},setup(n){let{mergedClsPrefixRef:r}=e(n),i=m(n),{mergedSizeRef:a,mergedDisabledRef:o}=i,s=h(n.defaultValue),c=t(()=>n.value),l=L(c,s),u=t(()=>l.value?.length||0),f=t(()=>Array.isArray(l.value)?new Set(l.value):new Set);return p(G,{checkedCountRef:u,maxRef:E(n,`max`),minRef:E(n,`min`),valueSetRef:f,disabledRef:o,mergedSizeRef:a,toggleCheckbox:function(e,t){let{nTriggerFormInput:r,nTriggerFormChange:a}=i,{onChange:o,"onUpdate:value":c,onUpdateValue:u}=n;if(Array.isArray(l.value)){let n=Array.from(l.value),i=n.findIndex(e=>e===t);e?~i||(n.push(t),u&&d(u,n,{actionType:`check`,value:t}),c&&d(c,n,{actionType:`check`,value:t}),r(),a(),s.value=n,o&&d(o,n)):~i&&(n.splice(i,1),u&&d(u,n,{actionType:`uncheck`,value:t}),c&&d(c,n,{actionType:`uncheck`,value:t}),o&&d(o,n),s.value=n,r(),a())}else e?(u&&d(u,[t],{actionType:`check`,value:t}),c&&d(c,[t],{actionType:`check`,value:t}),o&&d(o,[t]),s.value=[t],r(),a()):(u&&d(u,[],{actionType:`uncheck`,value:t}),c&&d(c,[],{actionType:`uncheck`,value:t}),o&&d(o,[]),s.value=[],r(),a())}}),{mergedClsPrefix:r}},render(){let{options:e,labelField:t,valueField:n}=this.$props;return o(),C(`div`,{class:b(`${this.mergedClsPrefix}-checkbox-group`),role:`group`},[e?(o(),C(I,{key:0},[F(()=>e.map(e=>{let r=e[n];return o(),w(W,{key:r,value:r,disabled:e.disabled,label:e[t]},null,8,[`value`,`disabled`,`label`])}))],64)):(o(),C(I,{key:1},[F(()=>this.$slots.default?.())],64))],2)}});export{W as n,K as t};