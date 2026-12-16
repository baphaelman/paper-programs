// A small text-only interpreter for length-prefixed Applesoft files.
// Commands come from a closed token table. Guest strings never become JS.
const keywords = (
  'END FOR NEXT DATA INPUT DEL DIM READ GR TEXT PR# IN# CALL PLOT HLIN VLIN ' +
  'HGR2 HGR HCOLOR= HPLOT DRAW XDRAW HTAB HOME ROT= SCALE= SHLOAD TRACE ' +
  'NOTRACE NORMAL INVERSE FLASH COLOR= POP VTAB HIMEM: LOMEM: ONERR RESUME ' +
  'RECALL STORE SPEED= LET GOTO RUN IF RESTORE & GOSUB RETURN REM STOP ON ' +
  'WAIT LOAD SAVE DEF POKE PRINT CONT LIST CLEAR GET NEW TAB( TO FN SPC( THEN ' +
  'AT NOT STEP + - * / ^ AND OR > = < SGN INT ABS USR FRE SCRN( PDL POS SQR ' +
  'RND LOG EXP COS SIN TAN ATN PEEK LEN STR$ VAL ASC CHR$ LEFT$ RIGHT$ MID$'
).split(' ');

function check(condition, message = 'Unsupported BASIC syntax') {
  if (!condition) throw new Error(message);
}

function binaryLines(bytes) {
  check(bytes instanceof Uint8Array && bytes.length >= 9 && bytes.length <= 32768,
    'Choose a length-prefixed Applesoft BASIC file of at most 32 KiB.');
  const word = at => bytes[at] | bytes[at + 1] << 8;
  check(word(0) === bytes.length - 2, 'BASIC length mismatch');
  let offset = 2, last = -1;
  const lines = [];
  while (offset + 2 <= bytes.length && word(offset)) {
    const number = word(offset + 2);
    const end = bytes.indexOf(0, offset + 4);
    check(end >= 0 && end - offset <= 1024 && word(offset) === 2049 + end - 1 &&
      number > last && number <= 63999, 'Invalid Applesoft line link or number');
    const body = bytes.subarray(offset + 4, end);
    let listing = '', quoted = false, comment = false, literal = false;
    for (const byte of body) {
      if (!quoted && !comment && !literal && byte >= 128) {
        const kw = keywords[byte - 128];
        check(kw, 'Unknown Applesoft token');
        listing += ' ' + kw + ' ';
        comment = kw === 'REM';
        literal = kw === 'DATA';
      } else {
        if (byte === 34) quoted = !quoted;
        if (!quoted && byte === 58) literal = false;
        // Preserve printable text but do not forward terminal controls.
        listing += byte >= 32 && byte < 127 ? String.fromCharCode(byte) : ' ';
      }
    }
    lines.push({number, body, listing});
    last = number;
    offset = end + 1;
  }
  check(lines.length > 0 && offset + 2 <= bytes.length, 'Missing end marker');
  return lines;
}

/** A human-readable listing. Keep the original byte stream for preservation. */
export function detokenize(bytes) {
  return binaryLines(bytes).map(l => l.number + ' ' + l.listing.trimStart()).join('\n');
}

function fields(s) {
  const result = [];
  let start = 0, quote = false;
  for (let i = 0; i <= s.length; i++) {
    if (s[i] === '"') quote = !quote;
    if (i === s.length || (s[i] === ',' && !quote)) {
      result.push(s.slice(start, i).trim().replace(/^"(.*)"$/, '$1'));
      start = i + 1;
    }
  }
  return result;
}

// Parse the original tokens, not the formatted source listing. Colons in
// strings, remarks and unquoted DATA fields require different treatment.
function parse(bytes) {
  const code = [], labels = new Map(), data = [];
  for (const {number,body} of binaryLines(bytes)) {
    const base = code.length;
    labels.set(number, base);
    let part = [], pos = 0;
    const submit = () => {
      if (part.length) code.push({number, part, next: 0});
      part = [];
    };
    while (pos < body.length) {
      const byte = body[pos++];
      if (byte === 0xb2) break; // REM
      if (byte === 0x83) {
        let quote = false, s = '';
        while (pos < body.length && (body[pos] !== 58 || quote)) {
          if (body[pos] === 34) quote = !quote;
          s += String.fromCharCode(body[pos++]);
        }
        data.push(...fields(s));
        continue;
      }
      if (byte >= 128) {
        const op = keywords[byte - 128], pair = part.at(-1) + op;
        if (['<>', '>=', '<=', '=>', '=<', '><'].includes(pair)) {
          part.pop();
          part.push(pair === '=>' ? '>=' : pair === '=<' ? '<=' : pair === '><' ? '<>' : pair);
        } else part.push(op);
      } else if (byte === 58) {
        submit();
      } else if (byte === 34) {
        let s = '"';
        while (pos < body.length && body[pos] !== 34) s += String.fromCharCode(body[pos++]);
        if (pos < body.length) pos++;
        part.push(s);
      } else if (byte > 32) {
        let simple = String.fromCharCode(byte);
        if (/[A-Za-z0-9.]/.test(simple)) {
          const follow = /[A-Za-z]/.test(simple) ? /[A-Za-z0-9]/ : /[0-9.]/;
          while (pos < body.length && follow.test(String.fromCharCode(body[pos]))) {
            simple += String.fromCharCode(body[pos++]);
          }
          if (/[A-Za-z]/.test(simple[0]) && (body[pos] === 36 || body[pos] === 37)) {
            simple += String.fromCharCode(body[pos++]);
          }
        }
        part.push(simple.toUpperCase());
      }
    }
    submit();
    for (let index = base; index < code.length; index++) code[index].next = code.length;
  }
  return {code, labels, data};
}

const ranks = new Map([
  ['OR',1], ['AND',2], ['=',4], ['<>',4], ['>',4], ['<',4], ['>=',4], ['<=',4],
  ['+',5], ['-',5], ['*',6], ['/',6], ['^',8]
]);
const funcs = new Set('SGN INT ABS SQR RND LOG EXP COS SIN TAN ATN LEN STR$ VAL ASC CHR$ LEFT$ RIGHT$ MID$'.split(' '));
const asNumber = v => {
  check(typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1.71e38, 'Invalid or overflowing number');
  return v;
};
const safe = v => {
  if (typeof v === 'number') return asNumber(v);
  check(typeof v === 'string' && v.length < 256, 'String too long');
  return v;
};
function binary(op, a, b) {
  check(typeof a === typeof b, 'Type mismatch');
  switch (op) {
    case '=': return +(a === b);
    case '<>': return +(a !== b);
    case '>': return +(a > b);
    case '<': return +(a < b);
    case '>=': return +(a >= b);
    case '<=': return +(a <= b);
    case '+': return safe(a + b);
  }
  asNumber(a); asNumber(b);
  switch (op) {
    case '-': return a - b;
    case '*': return a * b;
    case '/': check(b !== 0, 'Division by zero'); return a / b;
    case '^': return a ** b;
    case 'AND': return +(!!a && !!b);
    case 'OR': return +(!!a || !!b);
    default: throw new Error('Unsupported operator');
  }
}

function format(v) {
  return typeof v === 'string' ? v : String(Number(v.toPrecision(9))).replace(/^(-?)0\./, '$1.');
}

function terminal() {
  let x = 0, y = 0;
  const row = () => Array(40).fill(' ');
  let page = Array.from({length:24}, row);
  function newline() {
    x = 0;
    if (++y >= 24) {page.shift();page.push(row());y = 23;}
  }
  function write(raw) {
    for (const c of raw) {
      if (c === '\r' || c === '\n') newline();
      else if (c === '\b') {
        if (x > 0) x--;
        else if (y > 0) {y--;x = 39;}
        page[y][x] = ' ';
      } else if (c >= ' ' && c <= '~') {
        page[y][x++] = c;
        if (x === 40) newline();
      }
    }
  }
  return {
    write, newline,
    clear(){ x = y = 0;page = Array.from({length:24},row); },
    horizontal(col){x = Math.max(0,Math.min(39,Math.trunc(col) - 1));},
    vertical(line){y = Math.max(0,Math.min(23,Math.trunc(line) - 1));},
    column(){return x;},
    render(cursor) {
      return page.map((line,idx) => {
        const view = line.slice();
        if (cursor && idx === y) view[x] = '█';
        return view.join('');
      }).join('\n');
    }
  };
}

function createMachine(bytes) {
  const {code, labels, data} = parse(bytes);
  const mem = new Map(), bounds = new Map(), stack = [], tty = terminal();
  let index = 0, dataIndex = 0, tokens = [], pos = 0, waiting = null, typed = '';
  let seed = Math.floor(Math.random() * 2147483647) || 1;
  let cells = 0, depth = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];
  const match = t => peek() === t && !!take();
  const requireToken = t => check(match(t));
  const numeric = () => asNumber(expression());
  const count = () => Math.trunc(numeric());
  const go = line => {
    check(labels.has(line), 'Unknown line ' + line);
    index = labels.get(line);
  };
  const push = frame => { check(stack.length < 256, 'Stack limit exceeded');stack.push(frame); };
  const load = ref => mem.get(ref) ?? (ref.endsWith('$') ? '' : 0);
  function save(ref, val) {
    check(ref.endsWith('$') === (typeof val === 'string'), 'Type mismatch');
    check(mem.has(ref) || mem.size < 16384, 'Variable limit exceeded');
    mem.set(ref, ref.endsWith('%') ? Math.floor(asNumber(val)) : safe(val));
  }
  function args() {
    const values = [];
    do {
      check(values.length < 8);
      values.push(expression());
    } while (match(','));
    requireToken(')');
    return values;
  }
  function array(name, dims) {
    check(!bounds.has(name), 'Array already dimensioned');
    let length = 1;
    for (const dim of dims) {
      check(dim >= 0 && dim < 16384, 'Array dimension exceeds the limit');
      length *= dim + 1;
    }
    cells += length;
    check(cells <= 16384, 'Array limit exceeded');
    bounds.set(name,dims);
  }
  function reference(dim = false) {
    const raw = take();
    check(raw && /^[A-Z][A-Z0-9]*[%$]?$/.test(raw), 'Unsupported statement');
    const type = raw.match(/[%$]$/)?.[0] || '';
    const name = raw.replace(/[%$]$/, '').slice(0,2);
    const base = name + type;
    if (!match('(')) {check(!dim);return base;}
    const subs = args().map(v => Math.trunc(asNumber(v)));
    if (dim) {array(base,subs);return base;}
    if (!bounds.has(base)) array(base,subs.map(() => 10));
    const indices = bounds.get(base);
    check(subs.length === indices.length && subs.every((s,i) => s >= 0 && s <= indices[i]), 'Subscript out of bounds');
    return name + '(' + subs.join(',') + ')' + type;
  }
  function fn(f, values) {
    const [a,b,c] = values;
    switch (f) {
      case 'RND':
        asNumber(a);
        if (a < 0) seed = Math.max(1, Math.floor(-a % 2147483647));
        if (a !== 0) seed = seed * 16807 % 2147483647;
        return seed / 2147483647;
      case 'STR$':return format(asNumber(a));
      case 'CHR$':return String.fromCharCode(Math.trunc(asNumber(a)) & 127);
      case 'LEN': check(typeof a === 'string');return a.length;
      case 'VAL': check(typeof a === 'string');return parseFloat(a) || 0;
      case 'ASC': check(typeof a === 'string' && a.length > 0);return a.charCodeAt(0);
      case 'LEFT$': case 'RIGHT$': case 'MID$': {
        check(typeof a === 'string' && asNumber(b) >= 0);
        const n = Math.trunc(b);
        if (f === 'LEFT$') return a.slice(0,n);
        if (f === 'RIGHT$') return n ? a.slice(-n) : '';
        return a.slice(n-1, c === undefined ? undefined : n-1 + Math.trunc(asNumber(c)));
      }
      default: {
        const maths = {INT:Math.floor, SGN:Math.sign, ABS:Math.abs, SQR:Math.sqrt, LOG:Math.log,
          EXP:Math.exp, SIN:Math.sin, COS:Math.cos, TAN:Math.tan, ATN:Math.atan};
        return maths[f](asNumber(a));
      }
    }
  }
  function expression(rank=0) {
    check(++depth < 48, 'Expression too deep');
    let v;
    if (match('(')) {v = expression();requireToken(')');}
    else if (match('-')) v = -asNumber(expression(7));
    else if (match('+')) v = asNumber(expression(7));
    else if (match('NOT')) v = +!asNumber(expression(3));
    else if (funcs.has(peek())) {const f = take();requireToken('(');v = fn(f,args());}
    else if (peek()?.startsWith('"')) v = take().slice(1);
    else if (/^[.0-9]/.test(peek())) v = Number(take());
    else v = load(reference());
    safe(v);
    while ((ranks.get(peek()) || 0) > rank) {
      const op = take();
      v = safe(binary(op, v, expression(ranks.get(op))));
    }
    depth--;
    return v;
  }
  function print() {
    let skipBreak = false;
    while (pos < tokens.length) {
      skipBreak = true;
      if (match(';')) continue;
      if (match(',')) {
        const n = 16 - tty.column()%16;
        if (tty.column()+n >= 40) tty.newline();
        else tty.write(' '.repeat(n));
        continue;
      }
      if (match('SPC(')) {
        tty.write(' '.repeat(Math.max(0,Math.min(255,count()))));requireToken(')');
      } else if (match('TAB(')) {
        const to = Math.max(0,Math.min(254,count()-1));requireToken(')');
        if (to < tty.column()) tty.newline();
        tty.write(' '.repeat(Math.max(0, to - tty.column())));
      } else tty.write(format(expression()));
      skipBreak = false;
    }
    if (!skipBreak) tty.newline();
  }
  function fromField(ref, entry) {
    if (ref.endsWith('$')) return entry;
    return /^[-+]?(?:\d+\.?\d*|\.\d+)(?:E[-+]?\d+)?$/i.test(entry) ? Number(entry) : NaN;
  }
  function beginInput(key) {
    let prompt = '?';
    if (!key && peek()?.startsWith('"')) {prompt = take().slice(1);requireToken(';');}
    const refs = [];
    do {refs.push(reference());} while (!key && match(','));
    if (!key) tty.write(prompt);
    waiting = {refs,key};
    typed = '';
  }
  function send(ch) {
    if (!waiting) return;
    if (waiting.key) {
      const ref = waiting.refs[0];
      const value = fromField(ref,ch);
      if (typeof value === 'number' && !Number.isFinite(value)) return;
      save(ref,value);waiting = null;
      return;
    }
    if (ch === '\b') {
      if (typed) {typed = typed.slice(0,-1);tty.write(ch);}
    } else if (ch === '\r') {
      tty.newline();
      const input = fields(typed);
      typed = '';
      const values = waiting.refs.map((ref,i)=>fromField(ref,input[i] ?? ''));
      if (input.length < values.length || values.some(v=>typeof v === 'number' && !Number.isFinite(v))) {
        tty.write('?REENTER\r?');
        return;
      }
      values.forEach((v,i)=>save(waiting.refs[i],v));
      waiting = null;
    } else if (typed.length < 200) {
      tty.write(ch);typed += ch;
    }
  }
  function step() {
    if (index >= code.length) return;
    const line = code[index++];
    tokens = line.part;pos = 0;
    while (match('IF')) {
      if (!numeric()) {index = line.next;return;}
      if (match('THEN')) {
        if (/^\d+$/.test(peek())) {go(count());return;}
      } else check(peek() === 'GOTO');
    }
    const op = take();
    switch (op) {
      case 'END':case 'STOP':index = code.length;break;
      case 'NORMAL':case 'INVERSE':case 'FLASH':break;
      case 'HOME':tty.clear();break;
      case 'TEXT':tty.vertical(24);break;
      case 'HTAB':tty.horizontal(count());break;
      case 'VTAB':tty.vertical(count());break;
      case 'PRINT':print();break;
      case 'INPUT':case 'GET':beginInput(op === 'GET');break;
      case 'DIM':do {reference(true);} while(match(','));break;
      case 'RESTORE':dataIndex = 0;break;
      case 'READ':do {
        const ref = reference();
        check(dataIndex < data.length, 'Out of DATA');
        save(ref,fromField(ref,data[dataIndex++]));
      } while(match(','));break;
      case 'GOTO':case 'GOSUB':case 'ON': {
        let branch = op, selection = 1;
        if (op === 'ON') {selection = count();branch = take();check(['GOTO','GOSUB'].includes(branch));}
        const options = [];
        do {options.push(count());} while(match(','));
        if (selection > 0 && selection <= options.length) {
          if (branch === 'GOSUB') push({kind:'sub', index});
          go(options[selection-1]);
        }
        break;
      }
      case 'RETURN': {
        while (stack.length && stack.at(-1).kind === 'for') stack.pop();
        check(stack.length, 'Return without a matching subroutine');
        index = stack.pop().index;
        break;
      }
      case 'FOR': {
        const ref = reference();
        requireToken('=');
        save(ref,numeric());
        requireToken('TO');
        const limit = numeric();
        const stride = match('STEP') ? numeric() : 1;
        for (let i = stack.length-1; i >= 0 && stack[i].kind === 'for'; i--) {
          if (stack[i].ref === ref) {stack.length = i;break;}
        }
        push({kind:'for',ref,limit,stride,index});
        break;
      }
      case 'NEXT':do {
        const ref = pos < tokens.length ? reference() : null;
        if (ref !== null) {
          while (stack.length && stack.at(-1).kind === 'for' && stack.at(-1).ref !== ref) stack.pop();
        }
        const top = stack.at(-1);
        check(top?.kind === 'for', 'NEXT without a matching FOR');
        const v = load(top.ref) + top.stride;
        save(top.ref,v);
        if (top.stride >= 0 ? v <= top.limit : v >= top.limit) {
          index = top.index;
          // Empty FOR/NEXT loops were a common way to leave text on screen.
          if (code[index] === line) return 1;
          return;
        }
        stack.pop();
      } while(match(','));break;
      default: {
        if (op !== 'LET') pos--;
        const ref = reference();
        requireToken('=');
        save(ref,expression());
      }
    }
    check(pos === tokens.length, 'Unexpected BASIC expression');
  }
  return {
    step,send,
    line:()=>code[index-1]?.number,
    screen:()=>tty.render(!!waiting),
    mode:()=>waiting ? (waiting.key ? 'key' : 'line') : index >= code.length ? 'done' : 'running'
  };
}

/**
 * Run a known text program. All interpretation is bounded and cooperative.
 * No ROM, HTML injection, generated code, worker, disk or network interface.
 * Frames contain 24 lines of exactly 40 text cells with line separators.
 */
export function runBasic(bytes,{onScreen,onError,delayScale=1}) {
  let m, timer, ended=false, pumping=false, queue='', remaining=450000, display='';
  function stop() { ended=true;clearTimeout(timer);queue=''; }
  function finishError(error) {
    stop();
    const n=m?.line();
    onError(String(error.message || error)+(n ? ' at BASIC line '+n : ''));
  }
  function pump() {
    if (ended) return;
    pumping=true;
    try {
      const deadline=performance.now()+5;
      let steps=0, waits=0;
      while (++steps<1500 && waits<30 && performance.now()<deadline) {
        const status=m.mode();
        if (status==='done') break;
        if (status!=='running') {
          if (!queue) break;
          remaining=450000;
          m.send(queue[0]);queue=queue.slice(1);
        } else {
          check(--remaining>0,'The program took too long without input');
          waits+=m.step()||0;
        }
      }
      const status=m.mode();
      const next=m.screen();
      if (next+status!==display) {
        display=next+status;
        onScreen(next,status);
      }
      if (ended || status==='done') return;
      if (status==='running' || queue) timer=setTimeout(pump,Math.min(48,waits*1.4*Math.max(0,delayScale)));
    } catch (err) {finishError(err);} finally {pumping=false;}
  }
  const task={
    send(keys) {
      if (ended || !m || m.mode()==='done') return;
      queue=(queue+String(keys).slice(0,256).toUpperCase().replace(/\r\n?|\n/g,'\r')
        .replace(/[^\x20-\x7e\r\b]/g,'')).slice(0,256);
      // Preserve the delay of runs already in progress.
      if (!pumping && m.mode()!=='running') {clearTimeout(timer);timer=setTimeout(pump,0);}
    },
    stop, dispose:stop
  };
  try {m=createMachine(bytes);timer=setTimeout(pump,0);} catch(error){finishError(error);}
  return task;
}
