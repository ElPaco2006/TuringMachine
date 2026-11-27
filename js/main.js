class Transition {
    static LEFT_SHIFT = -1;
    static NO_SHIFT = 0;
    static RIGHT_SHIFT = 1;

    constructor(read, final_state, write, shift) {
        this.read = read;
        this.final_state = final_state;
        this.write = write;
        this.shift = shift;
    }

    static get_shift(shift) {
        shift = shift.toUpperCase();
        switch (shift) {
            case 'L':
                return this.LEFT_SHIFT;
            case 'R':
                return this.RIGHT_SHIFT;
            case 'N':
                return this.NO_SHIFT;
            case 'S':
                return this.NO_SHIFT;
        }
    }
}

class State {
    constructor(name, transitions, is_final) {
        this.name = name;
        this.transitions = transitions;
        this.is_final = is_final;
    }
}

class Tape {
    constructor(value, left, right) {
        this.value = value;
        this.left = left;
        this.right = right;
    }

    static fromString(string) {
        if (!string) return null;

        const tape = new Tape(string[0], null, null);
        let t = tape;
        for (let i = 1; i < string.length; i++) {
            t.right = new Tape(string[i], t, null);
            t = t.right;
        }
        return tape;
    }
}

class TuringMachine {
    constructor(states, input_alphabet, tape_alphabet, initial_state, blank_symbol) {
        this.states = states;
        this.input_alphabet = input_alphabet;
        this.tape_alphabet = tape_alphabet;
        this.initial_state = initial_state;
        this.blank_symbol = blank_symbol;

        this.tape = null;
        this.current_state = null;
    }

    step() {
        const c = this.tape.value;
        const transition = this.current_state.transitions.get(c);
        if (transition === undefined) {
            // console.log("Done!");
            // console.log(this.current_state.is_final);
        } else {
            this.tape.value = transition.write;
            this.current_state = transition.final_state;

            switch (transition.shift) {
                case Transition.LEFT_SHIFT:
                    if (this.tape.left == null) this.tape.left = new Tape(this.blank_symbol, null, this.tape);
                    this.tape = this.tape.left;
                    break
                case Transition.RIGHT_SHIFT:
                    if (this.tape.right == null) this.tape.right = new Tape(this.blank_symbol, this.tape, null);
                    this.tape = this.tape.right;
                    break
                case Transition.NO_SHIFT:
                    break
            }
        }
    }

    run() {
        while (!this.done) this.step();
    }

    get done() {
        return this.current_state.transitions.get(this.tape.value) === undefined;
    }

    get sucess() {
        return this.done && this.current_state.is_final;
    }

    setTape(tape) {
        this.tape = tape;
        this.current_state = this.initial_state;
    }

    printTape() {
        if (!this.tape) return;

        let t = this.tape;
        while (t.left) t = t.left;

        let s = '';
        while (t) {
            s += t.value;
            t = t.right;
        }

        console.log(s);
    }
}

function read_file() {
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

function parse_input(input) {
    const lines = input.split("\n");
    if (lines.length <= 8) {
        throw new Error("Faltan valores en la definición formal.");
    }

    // TODO: Convert to sets
    const machine_name = parse_name(lines[0]);
    const states = parse_brackets(lines[1]);
    const input_alphabet = parse_brackets(lines[2]);
    const tape_alphabet = parse_brackets(lines[3]);
    const initial_state = parse_value(lines[4]);
    const blank_symbol = parse_value(lines[5]);
    const final_states = parse_brackets(lines[6]);
    const transitions = parse_transitions(lines.slice(7));

    return {
        machine_name,
        states,
        input_alphabet,
        tape_alphabet,
        initial_state,
        blank_symbol,
        final_states,
        transitions,
    };
}

function parse_name(line) {
    const name = line.match(/#+(.*?)#+/)
    if (name) return name[1].trim();
    throw new Error("El nombre de la máquina no esta en el formato correcto");
}

function parse_brackets(line) {
    const values = line.match(/{(.*?)}/);
    if (values) return values[1].split(',').map(sanitize);
    throw new Error("Conjunto invalido.");
}

function parse_value(line) {
    const value = sanitize(line.slice(line.indexOf('=') + 1));
    if (value) return value;
    throw new Error("Sin valor asignado.");
}

function parse_transitions(lines) {
    let transitions = [];

    lines.forEach(line => {
        const transition = Array.from(line.matchAll(/\((.*?)\)/g));
        transitions.push([
            ...(transition[0][1].split(',').map(sanitize)),
            ...(transition[1][1].split(',').map(sanitize))
        ]);
    });

    return transitions;
}

function sanitize(input) {
    return input.trim() ? input.trim() : " ";
}

function create_machine(values) {
    const states = values.states.map(name => new State(name, new Map(), values.final_states.includes(name)));

    for (const transition of values.transitions) {
        const initial_state = states.find(state => state.name === transition[0]);
        const read = transition[1];
        const final_state = states.find(state => state.name === transition[2]);
        const write = transition[3];
        const shift = Transition.get_shift(transition[4]);

        initial_state.transitions.set(read, new Transition(read, final_state, write, shift));
    }

    const initial_state = states.find(state => state.name === values.initial_state);
    return new TuringMachine(states, values.input_alphabet, values.tape_alphabet, initial_state, values.blank_symbol);
}

const input = read_file();
const parsed_values = parse_input(input);
const turing_machine = create_machine(parsed_values);

turing_machine.setTape(Tape.fromString("111"));
console.log("Before: ");
turing_machine.printTape();
turing_machine.run();
console.log("After: ");
turing_machine.printTape();

console.log("");
turing_machine.setTape(Tape.fromString("1000100"));
console.log("Before: ");
turing_machine.printTape();
turing_machine.run();
console.log("After: ");
turing_machine.printTape();

console.log("");
turing_machine.setTape(Tape.fromString("1001001"));
console.log("Before: ");
turing_machine.printTape();
turing_machine.run();
console.log("After: ");
turing_machine.printTape();

//turing_machine.setTape(Tape.fromString("000"));
//turing_machine.setTape(Tape.fromString("00001000"));