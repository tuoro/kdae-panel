import{Ar as e,Fr as t,Ir as n,Lr as r,W as i,Zr as a,_i as o,bi as s,ci as c,gi as l,jr as u,kr as d,ui as f}from"./index-DOFOXb2E.js";import{i as p,t as m}from"./Input-PaFAP29U.js";import{n as h,t as g}from"./text-DYVsHF_C.js";import{t as _}from"./Spin-CWve9BQ0.js";import{n as v}from"./useConfigDraft-BBsKcC0t.js";import{n as y,o as b,t as x}from"./format-gc9NRBr1.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=r({__name:`ConfigView`,setup(r){let{loading:T,content:E,document:D,dirty:O}=v();return(r,v)=>(a(),e(l(i),{class:`editor-card`,"content-style":`padding: 0;`},{default:c(()=>[d(`div`,S,[d(`div`,C,[d(`span`,{class:o([`status-dot`,{changed:l(O)}])},null,2),d(`span`,w,s(l(D)?.path||`/etc/dae/config.dae`),1),l(O)?(a(),e(l(p),{key:0,size:`small`,type:`warning`,bordered:!1},{default:c(()=>[...v[1]||=[t(`未保存`,-1)]]),_:1})):u(``,!0)]),n(l(h),{size:`small`,wrap:``},{default:c(()=>[n(l(g),{depth:`3`},{default:c(()=>[t(s(l(x)(l(D)?.size)),1)]),_:1}),n(l(g),{depth:`3`},{default:c(()=>[t(`权限 `+s(l(D)?.mode||`—`),1)]),_:1}),n(l(g),{depth:`3`},{default:c(()=>[t(`SHA `+s(l(b)(l(D)?.hash)),1)]),_:1}),n(l(g),{depth:`3`},{default:c(()=>[t(s(l(y)(l(D)?.modifiedAt)),1)]),_:1})]),_:1})]),n(l(_),{show:l(T)},{default:c(()=>[n(l(m),{value:l(E),"onUpdate:value":v[0]||=e=>f(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
  ...
}

dns {
  upstream {
    ...
  }
}

routing {
  fallback: direct
}`,autosize:!1,rows:30,spellcheck:`false`},null,8,[`value`])]),_:1},8,[`show`])]),_:1}))}});export{T as default};