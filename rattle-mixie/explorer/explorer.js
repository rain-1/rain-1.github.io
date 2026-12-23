"use strict";
const el = id => document.getElementById(id);
const reference = Uint8Array.from(atob(proof.image), c => c.charCodeAt(0));
const root = "https://github.com/rain-1/mixie/blob/" + proof.revision + "/mir/";
const theorem = "sol/relocated-arena/loaded/src/Final.antt";
el("final").href = root + theorem;
el("instructions").href = root + "explorer/README.md";
el("self").textContent = proof.selfWords.toLocaleString("en-US");
el("client").textContent = proof.after.length;
const hex = n => n.toString(16).padStart(2, "0");
const number = n => n.toLocaleString("en-US");
let candidate = reference.slice(), stage = 0, ticket = 0, fileError = "";
function dump(bytes, start) {
  const rows = [];
  for (let i = start; i < Math.min(bytes.length, start + 192); i += 8)
    rows.push(hex(i).padStart(6, "0") + "   " + Array.from(bytes.slice(i, i + 8), hex).join(" "));
  return rows.join("\n") || "No bytes here";
}
const stages = [
  ["Client MIR", "One branch is dead.",
   "The client compares 7 with 7. The true branch adds one to the value. The other branch would return 99. Try changing the inputs to see what gets stored.",
   "mvp/abstract/relocated.mir", {"Original MIR": proof.source, "Input words": proof.before.join(" ")}],
  [proof.before.length + " → " + proof.after.length + " client words", "The branch disappears.",
   "The optimizer follows the known condition and drops the alternative. The residual program still masks the index and stores the incremented value. The wrapper reads this result from arena word " + number(65536 - proof.after.length) + ".",
   "native/AnalyzerSecond.antt", {"Residual MIR": proof.residual, "Output words": proof.after.join(" "), "Optimizer source": proof.optimizer}],
  ["Entry 0x" + hex(proof.entry), "Inside the optimizer.",
   "This is the optimizer executable. Its entry code sets up the process. The wrapper first checks the optimizer’s own image, then invokes it on the client with a budget of " + proof.budget + ". The disassembly shows the start of the file’s executable segment.",
   "native/Analyzer.antt", {"x86-64 entry": proof.asm, "Entry bytes": dump(reference, proof.start), "ELF header": dump(reference, 0)}],
  [number(reference.length) + " bytes", "Would a change pass?",
   "Compare a candidate against the bytes exported from the checked AnTT image. Flip the first instruction’s low bit or choose your own copy.",
   "sol/native-optimizer/verify-image.py", {"Candidate": "", "Reference": ""}]
];
function inspect() {
  const read = id => {
    const raw = el(id).value;
    if (!/^\d+$/.test(raw) || BigInt(raw) >= 1n << 64n) throw RangeError();
    return BigInt(raw);
  };
  try {
    const address = read("index") & 255n;
    const value = BigInt.asUintN(64, read("value") + 1n);
    el("result").textContent = "arena[" + address + "] ← " + value + " · return " + value;
  } catch {
    el("result").textContent = "Enter two whole numbers from 0 to 18446744073709551615.";
  }
}
function views(items) {
  el("views").replaceChildren();
  for (const [label, text] of Object.entries(items)) {
    const button = document.createElement("button");
    button.textContent = label;
    button.onclick = () => {
      for (const other of el("views").children) other.setAttribute("aria-pressed", other === button);
      el("source").textContent = text;
      el("source").scrollTop = 0;
    };
    el("views").append(button);
  }
  el("views").firstChild.click();
}
function compare() {
  if (fileError) {
    el("verdict").dataset.match = false;
    el("verdict").textContent = fileError;
    views({Candidate: "No file loaded"});
    return;
  }
  const diff = reference.findIndex((byte, i) => byte !== candidate[i]);
  el("verdict").dataset.match = diff < 0;
  el("verdict").textContent = diff < 0 ? "Match · all " + number(reference.length) + " bytes"
    : "Rejected at 0x" + hex(diff) + " · expected " + hex(reference[diff]) + ", got " + hex(candidate[diff]);
  const start = diff < 0 ? proof.start : diff - diff % 8;
  views({Candidate: dump(candidate, start), Reference: dump(reference, start)});
}
function show(i) {
  stage = i;
  const [metric, title, description, file, items] = stages[i];
  for (const [j, button] of Array.from(el("steps").children).entries())
    button.setAttribute("aria-pressed", j === i);
  el("title").textContent = title;
  el("metric").textContent = metric;
  el("description").textContent = description;
  el("trial").hidden = i !== 0;
  el("compare").hidden = i !== 3;
  el("evidence").href = root + file;
  el("evidence").textContent = ["Read client MIR", "Read the client proof", "Read the wrapper", "Read the verifier"][i] + " ↗";
  el("prev").disabled = i === 0;
  el("next").textContent = i === 3 ? "Start over ↺" : "Next →";
  if (i === 3) compare(); else views(items);
}
Array.from(el("steps").children).forEach((button, i) => button.onclick = () => show(i));
function move(i) {
  show(i);
  el("steps").scrollIntoView({block: "start"});
  el("steps").children[i].focus({preventScroll: true});
}
el("next").onclick = () => move((stage + 1) % stages.length);
el("prev").onclick = () => move(stage - 1);
el("trial").oninput = inspect;
function reset(flip) {
  ticket++;
  fileError = "";
  el("file").value = "";
  candidate = reference.slice();
  if (flip) candidate[proof.start] ^= 1;
  compare();
}
el("flip").onclick = () => reset(true);
el("reset").onclick = () => reset(false);
el("file").onchange = async event => {
  const file = event.target.files[0];
  if (!file) return;
  const id = ++ticket;
  try {
    if (file.size !== reference.length) throw Error("Rejected · " + number(file.size) + " bytes received");
    const buffer = await file.arrayBuffer();
    if (ticket !== id) return;
    candidate = new Uint8Array(buffer);
    fileError = "";
  } catch (error) {
    if (ticket !== id) return;
    fileError = error.message || "Unable to read the selected file";
  }
  if (stage === 3) compare();
};
inspect();
show(0);
