const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const statusNode = document.getElementById("status");
const boardNode = document.getElementById("board");
const winOverlay = document.getElementById("win-overlay");
const winLine = document.getElementById("win-line");
const resultModal = document.getElementById("result-modal");
const resultTitle = document.getElementById("result-title");
const resultMessage = document.getElementById("result-message");
const playAgainButton = document.getElementById("play-again");
const closeModalButton = document.getElementById("close-modal");
const playXButton = document.getElementById("play-x");
const playOButton = document.getElementById("play-o");
const restartButton = document.getElementById("restart");
const cellButtons = Array.from(document.querySelectorAll(".cell"));

const game = {
  values: Array(9).fill(" "),
  currentPlayer: "X",
  human: null,
  ai: null,
  gameOver: false,
  winningLine: null,
};

function setStatus(message) {
  statusNode.textContent = message;
}

function hideResultModal() {
  resultModal.classList.remove("show");
  resultModal.setAttribute("aria-hidden", "true");
}

function showResultModal(message) {
  resultTitle.textContent = "Result";
  resultMessage.textContent = message;
  resultModal.classList.add("show");
  resultModal.setAttribute("aria-hidden", "false");
}

function checkWin(values) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    if (values[a] === "X" && values[b] === "X" && values[c] === "X") {
      return 1;
    }
    if (values[a] === "O" && values[b] === "O" && values[c] === "O") {
      return -1;
    }
  }

  if (values.includes(" ")) {
    return 2;
  }

  return 0;
}

function getWinningLine(values) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line;
    const first = values[a];
    if (first !== " " && first === values[b] && first === values[c]) {
      return line;
    }
  }
  return null;
}

function drawWinningLine(line) {
  if (!line) {
    winOverlay.classList.remove("show");
    winLine.setAttribute("x1", "0");
    winLine.setAttribute("y1", "0");
    winLine.setAttribute("x2", "0");
    winLine.setAttribute("y2", "0");
    return;
  }

  const [startIndex, , endIndex] = line;
  const boardRect = boardNode.getBoundingClientRect();
  const startRect = cellButtons[startIndex].getBoundingClientRect();
  const endRect = cellButtons[endIndex].getBoundingClientRect();

  const startX = ((startRect.left + startRect.width / 2 - boardRect.left) / boardRect.width) * 100;
  const startY = ((startRect.top + startRect.height / 2 - boardRect.top) / boardRect.height) * 100;
  const endX = ((endRect.left + endRect.width / 2 - boardRect.left) / boardRect.width) * 100;
  const endY = ((endRect.top + endRect.height / 2 - boardRect.top) / boardRect.height) * 100;

  winOverlay.classList.remove("show");
  winLine.setAttribute("x1", startX.toFixed(2));
  winLine.setAttribute("y1", startY.toFixed(2));
  winLine.setAttribute("x2", endX.toFixed(2));
  winLine.setAttribute("y2", endY.toFixed(2));

  // Reflow ensures animation restarts each time a new strike line is shown.
  void winOverlay.getBoundingClientRect();
  winOverlay.classList.add("show");
}

function getPossibleMoves(values, player) {
  const moves = [];
  for (let i = 0; i < values.length; i += 1) {
    if (values[i] === " ") {
      moves.push([i, player]);
    }
  }
  return moves;
}

function nextPlayer(player) {
  return player === "X" ? "O" : "X";
}

function minimax(values, currentPlayer, maxMin, aiLetter) {
  const result = checkWin(values);
  if (result !== 2) {
    return aiLetter === "X" ? result : -result;
  }

  const moves = getPossibleMoves(values, currentPlayer);
  const scores = [];

  for (const [cell, player] of moves) {
    values[cell] = player;
    const score = minimax(values, nextPlayer(player), -maxMin, aiLetter);
    values[cell] = " ";
    scores.push(score);
  }

  return maxMin === -1 ? Math.min(...scores) : Math.max(...scores);
}

function updateBoardView() {
  for (let i = 0; i < game.values.length; i += 1) {
    const value = game.values[i];
    const button = cellButtons[i];

    button.textContent = value === " " ? "" : value;
    button.classList.toggle("x", value === "X");
    button.classList.toggle("o", value === "O");
  }
}

function setBoardEnabled(enabled) {
  for (let i = 0; i < game.values.length; i += 1) {
    const isEmpty = game.values[i] === " ";
    cellButtons[i].disabled = !(enabled && isEmpty);
  }
}

function finishIfGameOver() {
  const win = checkWin(game.values);
  if (win === 2) {
    return false;
  }

  game.gameOver = true;
  game.winningLine = getWinningLine(game.values);
  drawWinningLine(game.winningLine);
  setBoardEnabled(false);

  if ((win === 1 && game.human === "X") || (win === -1 && game.human === "O")) {
    setStatus("You win!");
    showResultModal("You win!");
  } else if ((win === 1 && game.ai === "X") || (win === -1 && game.ai === "O")) {
    setStatus("AI wins!");
    showResultModal("AI wins!");
  } else {
    setStatus("It's a tie!");
    showResultModal("It's a tie!");
  }

  return true;
}

function chooseBestAIMove() {
  let bestScore = -10;
  let bestMove = null;

  const possibleMoves = getPossibleMoves(game.values, game.currentPlayer);
  for (const move of possibleMoves) {
    const [cell, player] = move;
    game.values[cell] = player;
    const score = minimax(game.values, nextPlayer(player), -1, game.ai);
    game.values[cell] = " ";

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove;
}

function makeAIMove() {
  if (game.gameOver || !game.ai || game.currentPlayer !== game.ai) {
    return;
  }

  const aiMove = chooseBestAIMove();
  if (!aiMove) {
    return;
  }

  const [cell, player] = aiMove;
  game.values[cell] = player;
  game.currentPlayer = nextPlayer(game.currentPlayer);

  updateBoardView();
  if (finishIfGameOver()) {
    return;
  }

  setStatus("Your turn");
  setBoardEnabled(true);
}

function resetBoardOnly() {
  game.values = Array(9).fill(" ");
  game.currentPlayer = "X";
  game.gameOver = false;
  game.winningLine = null;
  updateBoardView();
  drawWinningLine(null);
  hideResultModal();
  setBoardEnabled(false);
}

function resetGame() {
  resetBoardOnly();
  game.human = null;
  game.ai = null;

  setStatus("Choose your mark to start");
  playXButton.disabled = false;
  playOButton.disabled = false;
  restartButton.disabled = true;
}

function startGame(humanLetter) {
  resetBoardOnly();

  game.human = humanLetter;
  game.ai = humanLetter === "X" ? "O" : "X";

  playXButton.disabled = true;
  playOButton.disabled = true;
  restartButton.disabled = false;

  if (game.currentPlayer === game.human) {
    setStatus("Your turn");
    setBoardEnabled(true);
  } else {
    setStatus("AI turn");
    setBoardEnabled(false);
    window.setTimeout(makeAIMove, 250);
  }
}

function startRematch() {
  if (!game.human) {
    hideResultModal();
    return;
  }

  startGame(game.human);
}

function handlePlayerMove(cell) {
  if (game.gameOver || !game.human) {
    return;
  }

  if (game.currentPlayer !== game.human || game.values[cell] !== " ") {
    return;
  }

  game.values[cell] = game.human;
  game.currentPlayer = nextPlayer(game.currentPlayer);

  updateBoardView();
  if (finishIfGameOver()) {
    return;
  }

  setStatus("AI turn");
  setBoardEnabled(false);
  window.setTimeout(makeAIMove, 250);
}

playXButton.addEventListener("click", () => startGame("X"));
playOButton.addEventListener("click", () => startGame("O"));
restartButton.addEventListener("click", resetGame);
playAgainButton.addEventListener("click", startRematch);
closeModalButton.addEventListener("click", hideResultModal);

resultModal.addEventListener("click", (event) => {
  if (event.target === resultModal) {
    hideResultModal();
  }
});

boardNode.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const cell = Number.parseInt(target.dataset.cell, 10);
  if (Number.isNaN(cell)) {
    return;
  }

  handlePlayerMove(cell);
});

window.addEventListener("resize", () => {
  if (game.winningLine) {
    drawWinningLine(game.winningLine);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    hideResultModal();
  }
});

resetGame();
