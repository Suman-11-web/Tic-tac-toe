// SPLASH SCREEN LOGIC
window.addEventListener('load', () => {
  setTimeout(() => {
    const splash = document.getElementById('splash-screen');
    splash.style.opacity = '0';
    setTimeout(() => {
      splash.style.visibility = 'hidden';
    }, 600); 
  }, 3000); 
});

// Epic Synth Audio Engine
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = new AudioContext();

function playSound(type) {
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  osc.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'click') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
    osc.start(now); osc.stop(now + 0.1);
  } else if (type === 'win') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(400, now);
    osc.frequency.setValueAtTime(500, now + 0.1);
    osc.frequency.setValueAtTime(600, now + 0.2);
    osc.frequency.setValueAtTime(800, now + 0.3);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.6);
    osc.start(now); osc.stop(now + 0.6);
  } else if (type === 'draw') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.4);
    gainNode.gain.setValueAtTime(0.3, now);
    gainNode.gain.linearRampToValueAtTime(0, now + 0.4);
    osc.start(now); osc.stop(now + 0.4);
  }
}

// Game State
let currentMode = 'solo'; 
let p1Symbol = 'X'; let p2Symbol = 'O';
let p1NameStr = 'Player'; let p2NameStr = 'Bot';
let gridSize = 3; 
let board = [];
let currentPlayer = 'X';
let gameActive = false;
let p1Score = 0; let p2Score = 0;

function showScreen(screenId) {
  playSound('click');
  document.querySelectorAll('.screen').forEach(s => {
    if(s.id !== 'splash-screen') s.classList.add('hidden');
  });
  document.getElementById(screenId).classList.remove('hidden');
}

function openSetup(mode) {
  currentMode = mode;
  document.getElementById('setup-title').innerText = mode === 'solo' ? 'Solo Mode Setup' : 'Play with Friend Setup';
  document.getElementById('p2-group').style.display = mode === 'solo' ? 'none' : 'block';
  document.getElementById('p1-label').innerText = mode === 'solo' ? 'Your Name' : 'Player 1 Name';
  showScreen('setup-screen');
}

function selectSymbol(symbol) {
  playSound('click');
  p1Symbol = symbol; p2Symbol = symbol === 'X' ? 'O' : 'X';
  document.getElementById('choose-x').classList.remove('active');
  document.getElementById('choose-o').classList.remove('active');
  document.getElementById(`choose-${symbol.toLowerCase()}`).classList.add('active');
}

function setGridSize(size) {
  playSound('click');
  gridSize = size;
  document.getElementById('grid-3').classList.remove('active');
  document.getElementById('grid-4').classList.remove('active');
  document.getElementById('grid-5').classList.remove('active');
  document.getElementById(`grid-${size}`).classList.add('active');
}

function startGame() {
  p1NameStr = document.getElementById('p1-name').value || 'Player 1';
  p2NameStr = currentMode === 'solo' ? 'Bot' : (document.getElementById('p2-name').value || 'Player 2');

  document.getElementById('game-mode-text').innerText = `${currentMode === 'solo' ? 'Solo Mode' : 'VS Mode'} (${gridSize}x${gridSize})`;
  document.getElementById('p1-name-display').innerText = p1NameStr;
  document.getElementById('p2-name-display').innerText = p2NameStr;
  
  document.getElementById('p1-symbol-display').innerText = p1Symbol;
  document.getElementById('p1-symbol-display').className = `symbol ${p1Symbol.toLowerCase()}-mark`;
  document.getElementById('p2-symbol-display').innerText = p2Symbol;
  document.getElementById('p2-symbol-display').className = `symbol ${p2Symbol.toLowerCase()}-mark`;

  p1Score = 0; p2Score = 0; updateScores();
  showScreen('game-screen');
  resetBoard();
}

function updateScores() {
  document.getElementById('p1-score').innerText = p1Score;
  document.getElementById('p2-score').innerText = p2Score;
}

function updateTurnIndicator() {
  if (!gameActive) return;
  document.getElementById('turn-indicator').innerText = currentPlayer === p1Symbol ? `${p1NameStr}'s Turn` : `${p2NameStr}'s Turn`;
}

function generateBoardHTML() {
  const boardEl = document.getElementById('game-board');
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${gridSize}, 1fr)`;
  board = new Array(gridSize * gridSize).fill("");

  let fontSize = '45px';
  if (gridSize === 4) fontSize = '35px';
  if (gridSize === 5) fontSize = '28px';

  for (let i = 0; i < gridSize * gridSize; i++) {
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.style.fontSize = fontSize;
    cell.onclick = () => handleClick(cell, i);
    boardEl.appendChild(cell);
  }
}

function handleClick(cellElement, index) {
  if (board[index] !== "" || !gameActive) return;

  playSound('click');
  board[index] = currentPlayer;
  cellElement.innerText = currentPlayer;
  cellElement.classList.add(`${currentPlayer.toLowerCase()}-mark`);

  checkWinner();

  if (gameActive) {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateTurnIndicator();
    if (currentMode === 'solo' && currentPlayer === p2Symbol) {
      setTimeout(botMove, 500); 
    }
  }
}

function botMove() {
  if (!gameActive) return;
  let emptySpots = [];
  board.forEach((val, idx) => { if(val === "") emptySpots.push(idx); });
  if (emptySpots.length > 0) {
    let randomIdx = emptySpots[Math.floor(Math.random() * emptySpots.length)];
    let cells = document.querySelectorAll('.cell');
    handleClick(cells[randomIdx], randomIdx);
  }
}

function checkWinner() {
  let roundWon = false;
  let winnerSymbol = null;

  for (let r = 0; r < gridSize; r++) {
    let first = board[r * gridSize];
    if (first === "") continue;
    let rowWin = true;
    for (let c = 1; c < gridSize; c++) {
      if (board[r * gridSize + c] !== first) { rowWin = false; break; }
    }
    if (rowWin) { roundWon = true; winnerSymbol = first; break; }
  }

  if (!roundWon) {
    for (let c = 0; c < gridSize; c++) {
      let first = board[c];
      if (first === "") continue;
      let colWin = true;
      for (let r = 1; r < gridSize; r++) {
        if (board[r * gridSize + c] !== first) { colWin = false; break; }
      }
      if (colWin) { roundWon = true; winnerSymbol = first; break; }
    }
  }

  if (!roundWon) {
    let first = board[0];
    let diagWin = first !== "";
    for (let i = 1; i < gridSize; i++) {
      if (board[i * gridSize + i] !== first) { diagWin = false; break; }
    }
    if (diagWin) { roundWon = true; winnerSymbol = first; }
  }

  if (!roundWon) {
    let first = board[gridSize - 1];
    let diagWin = first !== "";
    for (let i = 1; i < gridSize; i++) {
      if (board[i * gridSize + (gridSize - 1 - i)] !== first) { diagWin = false; break; }
    }
    if (diagWin) { roundWon = true; winnerSymbol = first; }
  }

  if (roundWon) {
    gameActive = false;
    let winnerName = winnerSymbol === p1Symbol ? p1NameStr : p2NameStr;
    document.getElementById('turn-indicator').innerText = "Game Over";
    
    if (winnerSymbol === p1Symbol) p1Score++;
    else p2Score++;
    
    updateScores();
    playSound('win');
    showWinModal(`${winnerName} Wins!`, "🏆");
    return;
  }

  if (!board.includes("")) {
    document.getElementById('turn-indicator').innerText = "Game Over";
    gameActive = false;
    playSound('draw');
    showWinModal("It's a Draw!", "🤝");
  }
}

function showWinModal(text, icon) {
  document.getElementById('winner-text').innerText = text;
  document.getElementById('modal-icon').innerText = icon;
  
  const modalContent = document.querySelector('.modal-content');
  modalContent.style.borderColor = text.includes("Draw") ? "#e57373" : "#81c784"; 

  setTimeout(() => {
    document.getElementById('win-modal').classList.add('show');
  }, 300); 
}

function closeModalAndReset() {
  playSound('click');
  document.getElementById('win-modal').classList.remove('show');
  setTimeout(() => { resetBoard(); }, 400); 
}

function resetBoard() {
  currentPlayer = 'X'; 
  gameActive = true;
  generateBoardHTML(); 
  updateTurnIndicator();

  if (currentMode === 'solo' && p2Symbol === 'X') {
    setTimeout(botMove, 500);
  }
}
