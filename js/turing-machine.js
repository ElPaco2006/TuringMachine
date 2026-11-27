class Transition {
    static LEFT_SHIFT = -1;
    static NO_SHIFT = 0;
    static RIGHT_SHIFT = 1;

    constructor(final_state, write, shift) {
        this.final_state = final_state;
        this.write = write;
        this.shift = shift;
    }

    static getShift(shift) {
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

    toString() {
        let t = this;
        while (t.left) t = t.left;

        let s = '';
        while (t) {
            s += t.value;
            t = t.right;
        }

        return s;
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
        if (this.tape == null) return;

        const c = this.tape.value;
        const transition = this.current_state.transitions.get(c);
        if (transition) {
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
        return !this.tape || this.current_state.transitions.get(this.tape.value) === undefined;
    }

    get success() {
        return this.done && this.current_state.is_final;
    }

    setTape(tape) {
        this.tape = tape;
        this.current_state = this.initial_state;
    }

    toString() {
        if (!this.tape) return '';

        let t = this.tape;
        while (t.left) t = t.left;

        let s = '';
        while (t && t.value !== this.blank_symbol) {
            s += t.value;
            t = t.right;
        }

        return s;
    }
}

function parseDefinition(input) {
    const lines = input.split("\n");
    if (lines.length <= 8) {
        throw new Error("Faltan valores en la definición formal.");
    }

    // TODO: Convert to sets
    const machine_name = parseName(lines[0]);
    const states = parseBrackets(lines[1]);
    const input_alphabet = parseBrackets(lines[2]);
    const tape_alphabet = parseBrackets(lines[3]);
    const initial_state = parseValue(lines[4]);
    const blank_symbol = parseValue(lines[5]);
    const final_states = parseBrackets(lines[6]);
    const transitions = parseTransitions(lines.slice(7));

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

function parseName(line) {
    const name = line.match(/#+(.*?)#+/)
    if (name) return name[1].trim();
    throw new Error("El nombre de la máquina no esta en el formato correcto");
}

function parseBrackets(line) {
    const values = line.match(/{(.*?)}/);
    if (values) return values[1].split(',').map(sanitize);
    throw new Error("Conjunto invalido.");
}

function parseValue(line) {
    const value = sanitize(line.slice(line.indexOf('=') + 1));
    if (value) return value;
    throw new Error("Sin valor asignado.");
}

function parseTransitions(lines) {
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

function createMachine(definition) {
    const states = definition.states.map(name => new State(name, new Map(), definition.final_states.includes(name)));

    for (const transition of definition.transitions) {
        const initial_state = states.find(state => state.name === transition[0]);
        const read = transition[1];
        const final_state = states.find(state => state.name === transition[2]);
        const write = transition[3];
        const shift = Transition.getShift(transition[4]);

        initial_state.transitions.set(read, new Transition(final_state, write, shift));
    }

    const initial_state = states.find(state => state.name === definition.initial_state);
    return new TuringMachine(states, definition.input_alphabet, definition.tape_alphabet, initial_state, definition.blank_symbol);
}
