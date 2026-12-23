"use strict";

const $ = selector => document.querySelector(selector);
const menu = $(".menu");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", open);
  $("#nav").classList.toggle("open", open);
}
menu.onclick = () => toggleMenu(!$("#nav").classList.contains("open"));
document.addEventListener("click", e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && $("#nav").classList.contains("open")) {
    toggleMenu(false);
    menu.focus();
  }
});
const links = [...document.querySelectorAll("#nav a")];
function trackSection() {
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const active = atBottom ? links[links.length - 1] : links.filter(link => $(link.hash).getBoundingClientRect().top <= 100).pop() || links[0];
  for (const link of links) {
    if (link === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", trackSection, {passive: true});
trackSection();

function copyButton(selector, getText) {
  const button = $(selector);
  const label = button.querySelector("span");
  let timer;
  button.onclick = async () => {
    const value = getText();
    let copied = false;
    try {
      await navigator.clipboard.writeText(value);
      copied = true;
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      document.body.append(field);
      field.select();
      try { copied = document.execCommand("copy"); }
      finally { field.remove(); button.focus(); }
    }
    label.textContent = copied ? "Copied!" : "Select manually";
    clearTimeout(timer);
    timer = setTimeout(() => label.textContent = "Copy", 1800);
  };
}

function selectButtons(attribute, selected, change) {
  for (const button of document.querySelectorAll("[data-" + attribute + "]")) {
    const value = button.dataset[attribute];
    button.setAttribute("aria-pressed", value === selected);
    button.onclick = () => change(value);
  }
}

const examples = {
  factorial: ["Factorial", ["n (0–20)", "10"]],
  fibonacci: ["Fibonacci", ["n (0–20)", "10"]],
  gcd: ["GCD", ["x", "48"], ["y", "18"]],
  power: ["Power", ["Base", "3"], ["Exponent", "5"]],
  sum: ["Array sum", ["Values, separated by commas", "5, 3, 7, 2"]],
  sort: ["Insertion sort", ["Values, separated by commas", "5, 3, 7, 2"]],
  bytecode: ["Inner bytecode VM", ["Opcode, value pairs", "0, 5, 1, 3"], ["Start", "0"]]
};
const program = $("#program");
for (const [key, [title]] of Object.entries(examples)) program.add(new Option(title, key));

let tab = "source";
const currentCode = () => programs[program.value][tab];
copyButton("#copy-code", currentCode);
copyButton("#copy-cmd", () => $("#cmd").textContent);

function highlight(line, n) {
  const tokens = /(#.*|\/\/.*|-- .*)|\b(def|while|if|else|elif|return|break|goto|void|static|import|theorem|fn|let|pub|int|unsigned|long)\b|\b(\d+)\b|\b(main|mem|compiled|W)\b/g;
  const result = document.createDocumentFragment();
  function span(style, text) {
    const element = document.createElement("span");
    element.className = style;
    element.textContent = text;
    result.append(element);
  }
  span("num", n);
  let pos = 0;
  for (const match of line.matchAll(tokens)) {
    result.append(line.slice(pos, match.index));
    span(match[1] ? "comment" : match[2] ? "kw" : match[3] ? "lit" : "name", match[0]);
    pos = match.index + match[0].length;
  }
  result.append(line.slice(pos));
  return result;
}

function showCode(next) {
  tab = next;
  selectButtons("tab", tab, showCode);
  const files = {source: program.value + ".word", mir: "residual.mir", c: "compiled.c",
                 asm: "compiled.s", proof: "src/Lib.antt"};
  $("#filename").textContent = files[tab];
  const listing = $("#listing");
  listing.classList.toggle("wrap-code", ["mir", "proof"].includes(tab));
  const code = $("#code");
  code.replaceChildren();
  currentCode().trimEnd().split("\n").forEach((line, i) => code.append(highlight(line, i + 1), "\n"));
  listing.scrollTo(0, 0);
}

function word(s) {
  if (!/^\d{1,20}$/.test(s.trim()) || BigInt(s) >= 2n ** 64n) {
    throw new Error("Enter whole numbers from 0 to 18446744073709551615.");
  }
  return BigInt(s);
}

function readInputs(key) {
  const x = $("#x").value;
  const y = $("#y") ? word($("#y").value) : 0n;
  if (["sum", "sort", "bytecode"].includes(key)) {
    const items = x.split(",");
    if (items.length > 256) throw new Error("Memory holds up to 256 values.");
    if (key === "bytecode" && items.length % 2) throw new Error("Give each opcode a value.");
    return [BigInt(items.length), y, items.map(word)];
  }
  const n = word(x);
  if (["factorial", "fibonacci"].includes(key) && n > 20n) {
    throw new Error("Choose n between 0 and 20 for this demo.");
  }
  return [n, y, []];
}

function run(event) {
  event?.preventDefault();
  const result = $("#result");
  const key = program.value;
  result.replaceChildren();
  function line(label, value) {
    const row = document.createElement("p");
    const number = document.createElement("b");
    number.textContent = String(value);
    row.append(label, number);
    result.append(row);
  }
  const status = document.createElement("strong");
  try {
    const [x, y, values] = readInputs(key);
    const bytes = Uint8Array.from(atob(programs[key].wasm), c => c.charCodeAt(0));
    const vm = new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;
    const memory = new BigUint64Array(vm.memory.buffer, vm.data.value, 256);
    function execute(fn) {
      memory.fill(0n);
      memory.set(values);
      return BigInt.asUintN(64, fn(x, y));
    }
    const a = execute(vm.interpreted);
    const snapshot = memory.slice();
    const b = execute(vm.specialized);
    line("Interpreter", a);
    line("Specialized", b);
    if (a !== b || !snapshot.every((v, i) => v === memory[i])) {
      throw new Error("The results or memory differ.");
    }
    if (key === "sort") line("Sorted", memory.slice(0, values.length).join(", "));
    status.textContent = "✓ Results and memory match";
  } catch (error) {
    status.className = "error";
    status.textContent = error.constructor === Error ? error.message :
      "This demo needs a browser with WebAssembly and 64-bit integer support.";
  }
  result.append(status);
}

function choose(key) {
  program.value = key;
  const fields = $("#inputs");
  fields.replaceChildren();
  examples[key].slice(1).forEach(([name, value], i) => {
    const field = document.createElement("div");
    const label = document.createElement("label");
    const input = document.createElement("input");
    label.htmlFor = input.id = i ? "y" : "x";
    label.textContent = name;
    input.value = value;
    if (value.includes(",")) field.className = "wide";
    else input.inputMode = "numeric";
    field.append(label, input);
    fields.append(field);
  });
  const hint = $("#hint");
  hint.hidden = key !== "bytecode";
  showCode(tab);
  run();
}
$("#inputs").oninput = () => $("#result").textContent = "Run both to compare these inputs.";
$("#runner").onsubmit = run;
program.onchange = () => choose(program.value);
choose("factorial");

const order = Object.keys(examples).sort((a, b) => programs[b].times.speedup - programs[a].times.speedup);
function benchmark(view) {
  selectButtons("view", view, benchmark);
  const speed = view === "speed";
  const table = document.createElement("table");
  const head = table.createTHead().insertRow();
  const columns = speed ? ["Program", "", "Speedup"] : ["Program", "VM", "Native", "C"];
  for (const title of columns) {
    const th = document.createElement("th");
    th.textContent = title;
    head.append(th);
  }
  const body = table.createTBody();
  for (const key of order) {
    const row = body.insertRow();
    const link = document.createElement("a");
    link.href = "#demo";
    link.textContent = examples[key][0];
    link.onclick = () => { tab = "source"; choose(key); };
    row.insertCell().append(link);
    const times = programs[key].times;
    if (speed) {
      const cell = row.insertCell();
      cell.className = "track";
      const bar = document.createElement("div");
      bar.style.setProperty("--length", times.speedup / programs[order[0]].times.speedup * 100 + "%");
      cell.append(bar);
      if (key === order[0]) row.className = "fastest";
      row.insertCell().textContent = times.speedup.toFixed(2) + "×";
    } else {
      const size = times.text_bytes;
      const values = view === "time" ? [times.vm_ns, times.native_ns, times.ref_ns] :
                                       [size.vm, size.compiled, size.reference];
      for (const value of values) row.insertCell().textContent = value.toFixed(view === "time" ? 2 : 0);
    }
  }
  $("#results").replaceChildren(table);
  $("#caption").textContent = {
    speed: "Interpreter time divided by specialized time on x86-64. Select a program name to try it in the playground.",
    time: "Median nanoseconds per call on x86-64. VM is the interpreter, Native is the specialized program and C is the handwritten reference.",
    size: "Bytes of executable code in each object file. VM is the shared interpreter, Native is the specialized program and C is the handwritten reference."
  }[view];
}
benchmark("speed");
