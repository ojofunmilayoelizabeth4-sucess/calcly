const expressionDisplay = document.querySelector("#expression");
const resultDisplay = document.querySelector("#result");
const keypad = document.querySelector("#keypad");
const historyList = document.querySelector("#history-list");
const historyEmpty = document.querySelector("#history-empty");
const clearHistoryButton = document.querySelector("#clear-history");

let expression = "";
let justEvaluated = false;
let history = [];

const operators = ["+", "−", "×", "÷"];

function updateDisplay() {
  expressionDisplay.textContent = expression || "\u00a0";
  resultDisplay.textContent = expression ? getPreview() : "0";
}

function getPreview() {
  try {
    const value = calculate(expression);
    return value === null ? " " : formatNumber(value);
  } catch {
    return " ";
  }
}

function formatNumber(number) {
  if (!Number.isFinite(number)) return "Error";
  const rounded = Number.parseFloat(number.toPrecision(12));
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 10
  }).format(rounded);
}

function calculate(input) {
  const normalized = input.replaceAll("×", "*").replaceAll("÷", "/").replaceAll("−", "-").replace(/\s+/g, "");
  if (!normalized) return null;

  // Accept only numeric characters and calculator operators before parsing.
  if (!/^[0-9.+*/-]+$/.test(normalized)) throw new Error("Invalid expression");

  let position = 0;

  function parseExpression() {
    let value = parseTerm();
    while (normalized[position] === "+" || normalized[position] === "-") {
      const operator = normalized[position++];
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseFactor();
    while (normalized[position] === "*" || normalized[position] === "/") {
      const operator = normalized[position++];
      const right = parseFactor();
      if (operator === "/" && right === 0) throw new Error("Cannot divide by zero");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  }

  function parseFactor() {
    if (normalized[position] === "+") {
      position++;
      return parseFactor();
    }
    if (normalized[position] === "-") {
      position++;
      return -parseFactor();
    }

    const start = position;
    let decimalCount = 0;
    while (position < normalized.length && /[0-9.]/.test(normalized[position])) {
      if (normalized[position] === ".") decimalCount++;
      if (decimalCount > 1) throw new Error("Invalid number");
      position++;
    }

    if (start === position) throw new Error("Incomplete expression");
    const number = Number(normalized.slice(start, position));
    if (!Number.isFinite(number)) throw new Error("Invalid number");
    return number;
  }

  const result = parseExpression();
  if (position !== normalized.length) throw new Error("Invalid expression");
  if (!Number.isFinite(result)) throw new Error("Invalid result");
  return result;
}

function appendValue(value) {
  if (justEvaluated && !operators.includes(value)) {
    expression = "";
  }
  justEvaluated = false;

  if (operators.includes(value)) {
    if (!expression) {
      if (value === "−") expression = value;
      updateDisplay();
      return;
    }
    const last = expression.at(-1);
    if (operators.includes(last)) {
      expression = expression.slice(0, -1) + value;
    } else if (last === ".") {
      expression += "0" + value;
    } else {
      expression += value;
    }
  } else if (value === ".") {
    const currentNumber = expression.split(/[+−×÷]/).at(-1);
    if (currentNumber.includes(".")) return;
    expression += currentNumber ? "." : "0.";
  } else {
    expression += value;
  }

  updateDisplay();
}

function clearAll() {
  expression = "";
  justEvaluated = false;
  updateDisplay();
}

function deleteLast() {
  if (justEvaluated) {
    clearAll();
    return;
  }
  expression = expression.slice(0, -1);
  updateDisplay();
}

function applyPercent() {
  if (!expression) return;
  const match = expression.match(/(\d+\.?\d*)$/);
  if (!match) return;
  const percentage = String(Number(match[0]) / 100);
  expression = expression.slice(0, match.index) + percentage;
  justEvaluated = false;
  updateDisplay();
}

function toggleSign() {
  if (!expression) {
    expression = "−";
    updateDisplay();
    return;
  }
  const match = expression.match(/(\d+\.?\d*|\.)$/);
  if (!match) {
    if (expression.endsWith("−")) expression = expression.slice(0, -1);
    else expression += "−";
    updateDisplay();
    return;
  }
  const start = match.index;
  const before = expression.slice(0, start);
  const number = match[0];
  const signPosition = before.length - 1;
  if (before.endsWith("−") && (signPosition === 0 || operators.includes(before[signPosition - 1]))) {
    expression = before.slice(0, -1) + number;
  } else {
    expression = before + "−" + number;
  }
  justEvaluated = false;
  updateDisplay();
}

function evaluateExpression() {
  if (!expression) return;
  try {
    const answer = calculate(expression);
    if (answer === null) return;
    const originalExpression = expression;
    const formatted = formatNumber(answer);
    history.unshift({ expression: originalExpression, result: formatted, value: answer });
    history = history.slice(0, 8);
    renderHistory();
    expression = String(Number.parseFloat(answer.toPrecision(12)));
    justEvaluated = true;
    expressionDisplay.textContent = `${originalExpression} =`;
    resultDisplay.textContent = formatted;
  } catch (error) {
    resultDisplay.textContent = error.message === "Cannot divide by zero" ? "Cannot divide by 0" : "Invalid input";
    justEvaluated = false;
  }
}

function renderHistory() {
  historyList.replaceChildren();
  historyEmpty.hidden = history.length > 0;
  historyList.hidden = history.length === 0;

  history.forEach(item => {
    const row = document.createElement("div");
    row.className = "history-item";

    const copy = document.createElement("div");
    copy.style.minWidth = "0";

    const expressionText = document.createElement("div");
    expressionText.className = "history-expression";
    expressionText.textContent = item.expression;

    const resultText = document.createElement("div");
    resultText.className = "history-result";
    resultText.textContent = `= ${item.result}`;

    copy.append(expressionText, resultText);

    const useButton = document.createElement("button");
    useButton.className = "history-use";
    useButton.type = "button";
    useButton.textContent = "Use";
    useButton.setAttribute("aria-label", `Use result ${item.result}`);
    useButton.addEventListener("click", () => {
      expression = String(Number.parseFloat(item.value.toPrecision(12)));
      justEvaluated = true;
      updateDisplay();
    });

    row.append(copy, useButton);
    historyList.append(row);
  });
}

keypad.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.value !== undefined) {
    appendValue(button.dataset.value);
    return;
  }

  switch (button.dataset.action) {
    case "clear": clearAll(); break;
    case "delete": deleteLast(); break;
    case "percent": applyPercent(); break;
    case "sign": toggleSign(); break;
    case "equals": evaluateExpression(); break;
  }
});

document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  if (/^[0-9.]$/.test(event.key)) {
    appendValue(event.key);
  } else if (event.key === "+") {
    appendValue("+");
  } else if (event.key === "-") {
    appendValue("−");
  } else if (event.key === "*") {
    appendValue("×");
  } else if (event.key === "/") {
    event.preventDefault();
    appendValue("÷");
  } else if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    evaluateExpression();
  } else if (event.key === "Backspace") {
    deleteLast();
  } else if (event.key === "Escape" || event.key === "Delete") {
    clearAll();
  } else if (event.key === "%") {
    applyPercent();
  }
});

clearHistoryButton.addEventListener("click", () => {
  history = [];
  renderHistory();
});

renderHistory();
updateDisplay();
