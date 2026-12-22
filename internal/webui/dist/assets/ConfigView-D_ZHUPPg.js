import{Ar as e,Fr as t,G as n,Ir as r,Lr as i,Mr as a,Zr as o,gi as s,hi as c,jr as l,li as u,si as d,vi as f}from"./index-VZRT3hLq.js";import{t as p}from"./Input-BuWkPQnY.js";import{t as m}from"./Space-DcPs63K6.js";import{t as h}from"./Spin-BpNA9_YU.js";import{t as g}from"./Tag-fHbuzjEA.js";import{t as _}from"./text-Cue2KFBc.js";import{n as v}from"./useConfigDraft-Dxg8ybWw.js";import{i as y,n as b,t as x}from"./format-DTY8-1vO.js";var S={class:`editor-meta`},C={class:`editor-path`},w={class:`mono`},T=i({__name:`ConfigView`,setup(i){let{loading:T,content:E,document:D,dirty:O}=v();return(i,v)=>(o(),l(c(n),{class:`editor-card`,"content-style":`padding: 0;`},{default:d(()=>[e(`div`,S,[e(`div`,C,[e(`span`,{class:s([`status-dot`,{changed:c(O)}])},null,2),e(`span`,w,f(c(D)?.path||`/etc/dae/config.dae`),1),c(O)?(o(),l(c(g),{key:0,size:`small`,type:`warning`,bordered:!1},{default:d(()=>[...v[1]||=[t(`未保存`,-1)]]),_:1})):a(``,!0)]),r(c(m),{size:`small`,wrap:``},{default:d(()=>[r(c(_),{depth:`3`},{default:d(()=>[t(f(c(x)(c(D)?.size)),1)]),_:1}),r(c(_),{depth:`3`},{default:d(()=>[t(`权限 `+f(c(D)?.mode||`—`),1)]),_:1}),r(c(_),{depth:`3`},{default:d(()=>[t(`SHA `+f(c(y)(c(D)?.hash)),1)]),_:1}),r(c(_),{depth:`3`},{default:d(()=>[t(f(c(b)(c(D)?.modifiedAt)),1)]),_:1})]),_:1})]),r(c(h),{show:c(T)},{default:d(()=>[r(c(p),{value:c(E),"onUpdate:value":v[0]||=e=>u(E)?E.value=e:null,type:`textarea`,class:`config-editor`,placeholder:`global {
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