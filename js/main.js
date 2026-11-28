let machine = null;

const btn_machine = document.getElementById('btn-machine');
const btn_tape = document.getElementById('btn-tape');
const btn_step = document.getElementById('btn-step');
const btn_run = document.getElementById('btn-run');

btn_machine.addEventListener('click', setMachine);
btn_tape.addEventListener('click', setTape);
btn_step.addEventListener('click', () => machineUpdate(false));
btn_run.addEventListener('click', () => machineUpdate(true));

btn_tape.addEventListener('click', updateTapeView);
btn_step.addEventListener('click', updateTapeView);
btn_run.addEventListener('click', updateTapeView);

btn_tape.disabled = true;
btn_step.disabled = true;
btn_run.disabled = true;

const machine_definition = document.getElementById('machine-definition');
const message_display = document.getElementById('message');
const runtime_message_display = document.getElementById('runtime-message');
const current_state_display = document.getElementById('current-state');
document.getElementById('file-input').addEventListener('change', readFile);
machine_definition.textContent = defaultDefinition();

function setMachine() {
    const input = machine_definition.value;
    document.title = "Maquinas de Turing";
    try {
        const definition = parseDefinition(input);
        machine = createMachine(definition)
        document.title = machine.name;
        showMessage("Maquina cargada.");

        btn_tape.disabled = false;
        btn_step.disabled = true;
        btn_run.disabled = true;
    } catch (e) {
        showMessage(e, "error");
    }
}

function setTape() {
    if (machine == null) return;
    current_state_display.textContent = ''
    runtime_message_display.textContent = '';

    const input = document.getElementById('tape-input').value;
    const tape = Tape.fromString(input);

    machine.setTape(tape);
    current_state_display.textContent = machine.current_state.name;
    btn_step.disabled = false;
    btn_run.disabled = false;
}

function machineUpdate(run) {
    if (machine == null) return;

    try {
        if (run) machine.run();
        else machine.step();

        current_state_display.textContent = machine.current_state.name;

        if (machine.done) {
            if (machine.success) showRuntimeMessage("Entrada valida.");
            else showRuntimeMessage("Entrada invalida.", "error");

            btn_step.disabled = true;
            btn_run.disabled = true;
        }
    } catch (err) {
        showRuntimeMessage(err, "error");
        btn_step.disabled = true;
        btn_run.disabled = true;
    }
}

function updateTapeView() {
    const viewer = document.getElementById('tape-viewer');
    while (viewer.firstChild) viewer.removeChild(viewer.firstChild);

    if (machine == null) return;
    if (machine.tape == null) return;

    const current_tape = machine.tape;
    let t = current_tape;
    while (t.left) t = t.left;

    while (t) {
        const p = document.createElement("p");
        p.innerText = t.value;
        p.classList.add('tape-element');
        if (t === current_tape) p.classList.add('tape-current');

        viewer.appendChild(p);
        t = t.right;
    }
}

function readFile(event) {
    const file = event.target.files[0];
    machine_definition.textContent = '';
    message_display.textContent = '';

    if (!file) {
        showMessage("No se ha seleccionado ningun archivo.", "error");
        return;
    }

    if (!file.type.startsWith("text")) {
        showMessage("Tipo de archivo no soportado. Tiene que ser texto plano.", "error");
        return;
    }

    const reader = new FileReader();
    reader.onload = () => {
        machine_definition.textContent = reader.result;
        setMachine();
    };
    reader.onerror = () => {
        showMessage("Error reading the file. Please try again.", "error");
    };
    reader.readAsText(file);
}

function showMessage(message, type) {
    message_display.textContent = message;
    message_display.style.color = type === "error" ? "red" : "green";
}

function showRuntimeMessage(message, type) {
    runtime_message_display.textContent = message;
    runtime_message_display.style.color = type === "error" ? "red" : "green";
}

function defaultDefinition() {
    return "" +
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
}