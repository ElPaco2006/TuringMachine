
let machine = null;

function setMachine() {
    const definition = readFile();
    const foo = parseDefinition(definition);
    machine = createMachine(foo)
}

function setTape() {
    if (machine == null) return;

    const input = document.getElementById('tape-input').value;
    const tape = Tape.fromString(input);

    machine.setTape(tape);
}

function machineStep() {
    if (machine == null) return;
    machine.step();
    updateTapeView();
}

function machineRun() {
    if (machine == null) return;
    machine.run();
    updateTapeView();
}

function updateTapeView() {
    if (machine == null) return;
    if (machine.tape == null) return;

    const viewer = document.getElementById('tape-viewer');
    while (viewer.firstChild) viewer.removeChild(viewer.firstChild);

    const current_tape = machine.tape;
    let t = current_tape;
    while (t.left) t = t.left;

    while (t) {
        const p = document.createElement("p");
        p.innerText = t.value;

        const node = viewer.appendChild(p);
        if (t === current_tape) node.style.color = 'red';
        t = t.right;
    }
}

function readFile() {
    const input =
        "###Máquina de Turing para calcular complemento a2###\n" +
        "Q={q0,q1,q2,q3}\n" +
        "Σ={0,1}\n" +
        "T={0,1}\n" +
        "q0=q0\n" +
        "B=%\n" +
        "F={q3}\n" +
        "δ (q0,0)=(q0,1,R)\n" +
        "δ (q0,1)=(q0,0,R)\n" +
        "δ (q0,%)=(q1,%,L)\n" +
        "δ (q1,0)=(q3,1,R)\n" +
        "δ (q1,1)=(q2,0,L)\n" +
        "δ (q2,1)=(q2,0,L)\n" +
        "δ (q2,0)=(q3,1,S)\n" +
        "δ (q2,%)=(q3,1,S)";

    return input;
}

setMachine();


document.getElementById('set-tape-btn').addEventListener('click', setTape);
document.getElementById('btn-step').addEventListener('click', machineStep);
document.getElementById('btn-run').addEventListener('click', machineRun);