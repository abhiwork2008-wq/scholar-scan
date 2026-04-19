class Calculator {
    constructor(previousOperandTextElement, currentOperandTextElement) {
        this.previousOperandTextElement = previousOperandTextElement;
        this.currentOperandTextElement = currentOperandTextElement;
        this.clear();
    }

    clear() {
        this.currentOperand = '0';
        this.previousOperand = '';
        this.operation = undefined;
        this.currentOperandTextElement.classList.remove('quirk');
    }

    delete() {
        if (this.currentOperand === 'fhaaaa') {
            this.currentOperand = '0';
            this.currentOperandTextElement.classList.remove('quirk');
            return;
        }
        
        if (this.currentOperand === '0') return;
        
        this.currentOperand = this.currentOperand.toString().slice(0, -1);
        if (this.currentOperand === '') this.currentOperand = '0';
    }

    appendNumber(number) {
        if (this.currentOperand === 'fhaaaa') {
            this.currentOperand = '';
            this.currentOperandTextElement.classList.remove('quirk');
        }
        
        if (number === '.' && this.currentOperand.includes('.')) return;
        
        if (this.currentOperand === '0' && number !== '.') {
            this.currentOperand = number.toString();
        } else {
            this.currentOperand = this.currentOperand.toString() + number.toString();
        }
    }

    chooseOperation(operation) {
        if (this.currentOperand === 'fhaaaa') {
            this.currentOperand = '0';
            this.currentOperandTextElement.classList.remove('quirk');
        }

        if (this.currentOperand === '0' && this.previousOperand === '') return;
        
        if (this.previousOperand !== '') {
            this.compute();
        }
        this.operation = operation;
        this.previousOperand = this.currentOperand;
        this.currentOperand = '0';
    }

    compute() {
        let computation;
        const prev = parseFloat(this.previousOperand);
        let current = parseFloat(this.currentOperand);
        
        if (this.currentOperand === 'fhaaaa') {
            current = 0;
        }

        if (isNaN(prev) || isNaN(current)) return;

        switch (this.operation) {
            case 'add':
                computation = prev + current;
                break;
            case 'subtract':
                computation = prev - current;
                break;
            case 'multiply':
                computation = prev * current;
                break;
            case 'divide':
                if (current === 0) {
                    computation = "Error"; // Prevent division by zero
                } else {
                    computation = prev / current;
                }
                break;
            default:
                return;
        }
        
        this.currentOperand = computation.toString();
        this.operation = undefined;
        this.previousOperand = '';

        this.checkQuirk();
    }

    checkQuirk() {
        // If the result is exactly 0, change to "fhaaaa"
        if (this.currentOperand === '0' || parseFloat(this.currentOperand) === 0) {
            this.currentOperand = 'fhaaaa';
            this.currentOperandTextElement.classList.add('quirk');
        } else {
            this.currentOperandTextElement.classList.remove('quirk');
        }
    }

    getDisplayNumber(number) {
        if (number === 'fhaaaa' || number === 'Error') return number;
        
        const stringNumber = number.toString();
        const integerDigits = parseFloat(stringNumber.split('.')[0]);
        const decimalDigits = stringNumber.split('.')[1];
        let integerDisplay;
        
        if (isNaN(integerDigits)) {
            integerDisplay = '0';
        } else {
            integerDisplay = integerDigits.toLocaleString('en', { maximumFractionDigits: 0 });
        }
        
        if (decimalDigits != null) {
            return `${integerDisplay}.${decimalDigits}`;
        } else {
            return integerDisplay;
        }
    }

    updateDisplay() {
        this.currentOperandTextElement.innerText = this.getDisplayNumber(this.currentOperand);
        if (this.operation != null) {
            let opSymbol = '';
            switch(this.operation) {
                case 'add': opSymbol = '+'; break;
                case 'subtract': opSymbol = '-'; break;
                case 'multiply': opSymbol = '×'; break;
                case 'divide': opSymbol = '÷'; break;
            }
            this.previousOperandTextElement.innerText = `${this.getDisplayNumber(this.previousOperand)} ${opSymbol}`;
        } else {
            this.previousOperandTextElement.innerText = '';
        }
    }
}

const previousOperandTextElement = document.getElementById('previous-operand');
const currentOperandTextElement = document.getElementById('current-operand');
const calculator = new Calculator(previousOperandTextElement, currentOperandTextElement);
calculator.updateDisplay();

// Event delegation for all buttons
document.querySelector('.buttons-grid').addEventListener('click', (e) => {
    if (!e.target.matches('button')) return;
    
    const button = e.target;
    
    if (button.classList.contains('number')) {
        calculator.appendNumber(button.innerText);
        calculator.updateDisplay();
    } 
    else if (button.dataset.action === 'clear') {
        calculator.clear();
        calculator.updateDisplay();
    } 
    else if (button.dataset.action === 'delete') {
        calculator.delete();
        calculator.updateDisplay();
    } 
    else if (button.dataset.action === 'calculate') {
        calculator.compute();
        calculator.updateDisplay();
    } 
    else if (button.classList.contains('operator')) {
        calculator.chooseOperation(button.dataset.action);
        calculator.updateDisplay();
    }
});

// Keyboard support
document.addEventListener('keydown', (e) => {
    if (e.key >= 0 && e.key <= 9 || e.key === '.') {
        calculator.appendNumber(e.key);
        calculator.updateDisplay();
    }
    if (e.key === '=' || e.key === 'Enter') {
        e.preventDefault();
        calculator.compute();
        calculator.updateDisplay();
    }
    if (e.key === 'Backspace') {
        calculator.delete();
        calculator.updateDisplay();
    }
    if (e.key === 'Escape') {
        calculator.clear();
        calculator.updateDisplay();
    }
    if (e.key === '+' || e.key === '-') {
        let action = e.key === '+' ? 'add' : 'subtract';
        calculator.chooseOperation(action);
        calculator.updateDisplay();
    }
    if (e.key === '*' || e.key === '/') {
        let action = e.key === '*' ? 'multiply' : 'divide';
        calculator.chooseOperation(action);
        calculator.updateDisplay();
    }
});
