// A small, executable transcription of Mixie.Stage and Mixie.Arithmetic.
// Trees are either nullary names or arrays starting with a constructor.
const A = 'arg', H = 'here', L = 'walkL', R = 'walkR', U = 'loopL', V = 'loopR';
const tags = [A,H,L,R,U,V,'atom','quote','branch','later'];
const nameOf = t => typeof t === 'string' ? t : t[0];
const atom = n => ['atom',n];
const later = (op,a,b) => ['later',op,a,b];
const branch = (k,a,b) => ['branch',k,a,b];
const pair = (a,b) => later('pair',a,b);
const hits = (k,s) => k === 'form '+tags.indexOf(nameOf(s)) ||
  (s[0]==='later' && k.startsWith('symbol ') && s[1]===k.replace('symbol','label'));
const unpair = (f,t) => t[0]==='later' && t[1]==='pair' ? f(t[2],t[3]) : A;
function apply(op,a,b) {
  if (op.startsWith('label ') || op==='pair') return later(op,a,b);
  if (op==='wrap') return ['quote',a];
  if (op==='rebuild' && a[0]==='later') return unpair((l,r)=>later(a[1],l,r),b);
  if (op==='select' && a[0]==='branch') return unpair((s,p)=>unpair((l,r)=>hits(a[1],s)?l:r,p),b);
  if (a[0]==='atom' && b[0]==='atom') {
    if (op==='plus') return atom(a[1]+b[1]);
    if (op==='times') return atom(a[1]*b[1]);
  }
  return A;
}
function fold(f,z,t) {
  if (t[0]==='later' || t[0]==='branch') return f(t,fold(f,z,t[2]),fold(f,z,t[3]));
  return f(t,z,z);
}
function evaluate(p,x,u,v,s,l,r) {
  const sub = q => evaluate(q,x,u,v,s,l,r);
  switch(nameOf(p)) {
    case A: return x;
    case H: return s;
    case L: return l;
    case R: return r;
    case U: return u;
    case V: return v;
    case 'atom': return p;
    case 'quote': return p[1];
    case 'branch': return sub(hits(p[1],s)?p[2]:p[3]);
    case 'later': return apply(p[1],sub(p[2]),sub(p[3]));
  }
}
const interpret = (p,s,x) => fold((t,u,v)=>fold((a,l,r)=>evaluate(p,t,u,v,a,l,r),t,s),A,x);
const run = (p,x) => fold((t,u,v)=>evaluate(p,t,u,v,A,t,t),A,x);

const M = branch('form 1',later('wrap',A,A),
  branch('form 2',U,branch('form 3',V,
    branch('form 8',later('select',H,pair(A,pair(L,R))),
      branch('form 9',later('rebuild',H,pair(L,R)),H)))));
const evaluator = branch('form 0',A,branch('form 6',H,
  branch('symbol 0',later('plus',L,R),later('times',L,R))));
const add = (a,b) => later('label 0',a,b);
const mul = (a,b) => later('label 1',a,b);
const programs = [mul(add(A,atom(2)),A), add(mul(A,A),atom(3)), mul(add(A,atom(1)),add(A,atom(2))), add(atom(2),atom(3))];

const boot = interpret(M,M,M);
const compiler = run(boot,evaluator);
const fixed = JSON.stringify(run(boot,M))===JSON.stringify(boot);

function print(t) {
  if (typeof t==='string') return t;
  const parens = v => typeof v==='string' ? v : '('+print(v)+')';
  if (t[0]==='quote') return 'quote '+parens(t[1]);
  if (t[0]==='atom') return 'atom '+t[1];
  const op = t[1].includes(' ') ? '('+t[1]+')' : t[1];
  return t[0]+' '+op+' '+parens(t[2])+' '+parens(t[3]);
}
function pretty(t,prefix='') {
  const line = print(t);
  if(line.length+prefix.length<65 || t.length!==4) return line;
  const pad = prefix+'  ';
  const child = q => typeof q==='string' ? q : '('+pretty(q,pad)+')';
  return line.split(' ').slice(0,t[1].includes(' ')?3:2).join(' ')+'\n'+pad+child(t[2])+'\n'+pad+child(t[3]);
}
const byId = id => document.getElementById(id);
const show = (id,text) => { byId(id).textContent=text; };
show('fixed', fixed?'✓ run boot M ≡ boot':'Self-application failed');
show('boot-tree',pretty(boot));
show('compiler-tree',pretty(compiler));
show('interpreter-tree',pretty(evaluator));
let source, residual;
function execute() {
  const n = Number(byId('input').value);
  const a = interpret(evaluator,source,atom(n)), b = run(residual,atom(n));
  show('number',n);
  show('original',a[1]);
  show('answer',b[1]);
  show('equal',a[1]===b[1]?'≡':'≠');
}
function compile() {
  source = programs[byId('program').selectedIndex];
  residual = run(compiler,source);
  show('encoded',pretty(source));
  show('output',pretty(residual));
  execute();
}
byId('program').addEventListener('change',compile);
byId('input').addEventListener('input',execute);
compile();
