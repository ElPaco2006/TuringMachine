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
            default:
                return null;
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
    constructor(name, states, input_alphabet, tape_alphabet, initial_state, blank_symbol) {
        this.name = name;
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
        } else {
            if (c !== this.blank_symbol && !this.input_alphabet.includes(c)) {
                throw new Error('Simbolo invalido en la cinta');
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
    const name = parseName(lines[0]);

    let states, input_alphabet, tape_alphabet, initial_state, blank_symbol, final_states, transitions;
    try {
        states = parseBrackets(lines[1]);
    } catch (err) {
        throw new Error("Error al leer los estados.");
    }

    try {
        input_alphabet = parseBrackets(lines[2]);
    } catch (err) {
        throw new Error("Error al leer el alfabeto de entrada.");
    }

    try {
        tape_alphabet = parseBrackets(lines[3]);
    } catch (err) {
        throw new Error("Error al leer el alfabeto de la cinta.");
    }

    try {
        initial_state = parseValue(lines[4]);
    } catch (err) {
        throw new Error("Error al leer el alfabeto de entrada.");
    }

    try {
        blank_symbol = parseValue(lines[5]);
    } catch (err) {
        throw new Error("Error al leer el simbolo vacio.");
    }

    try {
        final_states = parseBrackets(lines[6]);
    } catch (err) {
        throw new Error("Error al leer los estados finales.");
    }

    try {
        transitions = parseTransitions(lines.slice(7));
    } catch (err) {
        throw new Error("Error al leer las transiciones.");
    }

    validateInput(states, input_alphabet, tape_alphabet, initial_state, blank_symbol, final_states, transitions);

    return {
        name,
        states,
        input_alphabet,
        tape_alphabet,
        initial_state,
        blank_symbol,
        final_states,
        transitions,
    };
}

function validateInput(states, input_alphabet, tape_alphabet, initial_state, blank_symbol, final_states, transitions) {
    const states_s = new Set(states);
    const final_states_s = new Set(final_states);
    const input_alphabet_s = new Set(input_alphabet);
    const tape_alphabet_s = new Set(tape_alphabet);

    if (!final_states_s.isSubsetOf(states_s)) {
        throw new Error("Hay estados finales que no estan en el conjunto de estados.");
    }
    if (!tape_alphabet_s.isSupersetOf(input_alphabet_s)) {
        throw new Error("El alfabeto de cinta debe ser un superconjunto del alfabeto de entrada.");
    }
    if (!states_s.has(initial_state)) {
        throw new Error("El estado inicial no esta en el conjunto de estados.");
    }

    input_alphabet_s.add(blank_symbol);
    for (const transition of transitions) {
        const initial_state = states.find(state => state.name === transition[0]);
        const read = transition[1];
        const final_state = states.find(state => state.name === transition[2]);
        const write = transition[3];
        const shift = Transition.getShift(transition[4]);

        if (states_s.has(!initial_state) || states_s.has(!final_state))
            throw new Error("Las transiciones tienen estados que no estan el conjunto de estados.");
        if (!input_alphabet_s.has(read) || !input_alphabet_s.has(write))
            throw new Error("Las transiciones tienen simbolos que no estan en el alfabeto.");
        if (shift === null)
            throw new Error("Las transiciones tienen un movimiento de la cinta invalido.")
    }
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
    return new TuringMachine(definition.name, states, definition.input_alphabet, definition.tape_alphabet, initial_state, definition.blank_symbol);
}
