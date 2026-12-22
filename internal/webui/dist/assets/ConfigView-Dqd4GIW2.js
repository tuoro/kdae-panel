import{Ar as e,G as t,Ir as n,Lr as r,Mr as i,Qr as a,Rr as o,_i as s,bi as c,di as l,jr as u,li as d,vi as f}from"./index-IjNlcflk.js";import{i as p,t as m}from"./Input-BJzhg1xF.js";import{n as h,t as g}from"./text-C8bymGkG.js";import{t as _}from"./Spin-Ci8NQxR9.js";import{n as v}from"./useConfigDraft-C0_Q7EHV.js";import{a as y,n as b,t as x}from"./format-DoAguy9_.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=o({__name:`ConfigView`,setup(o){let{loading:T,content:E,document:D,dirty:O}=v();return(o,v)=>(a(),u(s(t),{class:`editor-card`,"content-style":`padding: 0;`},{default:d(()=>[e(`div`,S,[e(`div`,C,[e(`span`,{class:f([`status-dot`,{changed:s(O)}])},null,2),e(`span`,w,c(s(D)?.path||`/etc/dae/config.dae`),1),s(O)?(a(),u(s(p),{key:0,size:`small`,type:`warning`,bordered:!1},{default:d(()=>[...v[1]||=[n(`未保存`,-1)]]),_:1})):i(``,!0)]),r(s(h),{size:`small`,wrap:``},{default:d(()=>[r(s(g),{depth:`3`},{default:d(()=>[n(c(s(x)(s(D)?.size)),1)]),_:1}),r(s(g),{depth:`3`},{default:d(()=>[n(`权限 `+c(s(D)?.mode||`—`),1)]),_:1}),r(s(g),{depth:`3`},{default:d(()=>[n(`SHA `+c(s(y)(s(D)?.hash)),1)]),_:1}),r(s(g),{depth:`3`},{default:d(()=>[n(c(s(b)(s(D)?.modifiedAt)),1)]),_:1})]),_:1})]),r(s(_),{show:s(T)},{default:d(()=>[r(s(m),{value:s(E),"onUpdate:value":v[0]||=e=>l(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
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