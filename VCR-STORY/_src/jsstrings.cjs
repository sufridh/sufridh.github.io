// Reads a script on stdin; prints its string and template literals with positions.
// Needs acorn and acorn-walk (npm i acorn acorn-walk) in the working directory.
const path=require('path');const req=m=>require(require.resolve(m,{paths:[process.cwd()]}));
const acorn=req('acorn'),walk=req('acorn-walk');
let src='';process.stdin.on('data',d=>src+=d).on('end',()=>{
  const ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'script',allowAwaitOutsideFunction:true,allowReturnOutsideFunction:true});
  const out=[];
  walk.fullAncestor(ast,(n,anc)=>{
    const p=anc[anc.length-2];
    const isKey=!!(p&&((p.type==='Property'&&p.key===n&&!p.computed)||(p.type==='MemberExpression'&&p.property===n&&p.computed&&false)));
    const inTagged=!!(p&&p.type==='TaggedTemplateExpression');
    if(n.type==='Literal'&&typeof n.value==='string')out.push({kind:'str',start:n.start,end:n.end,isKey});
    if(n.type==='TemplateLiteral'&&!inTagged)out.push({kind:'tpl',start:n.start,end:n.end,isKey:false,
      quasis:n.quasis.map(q=>({start:q.start,end:q.end})),exprs:n.expressions.map(e=>({start:e.start,end:e.end}))});
  });
  out.sort((a,b)=>a.start-b.start);process.stdout.write(JSON.stringify(out));
});
