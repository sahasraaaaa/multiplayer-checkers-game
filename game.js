class CheckersGame {
    constructor() {
        this.canvas = document.getElementById('gameBoard');
        this.ctx = this.canvas.getContext('2d');
        this.squareSize = 80;

        // Game state
        this.board = [];
        this.currentPlayer = 'red';
        this.selectedPiece = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.gameMode = 'ai';

        // Timers
        this.redTime = 300; // 5 minutes in seconds
        this.blackTime = 300;
        this.timerInterval = null;

        // Drag and drop
        this.isDragging = false;
        this.draggedPiece = null;
        this.mouseX = 0;
        this.mouseY = 0;

        this.initializeBoard();
        this.setupEventListeners();
        this.drawBoard();
        this.startTimer();
        this.updateStats();
    }

    initializeBoard() {
        this.board = Array(8).fill(null).map(() => Array(8).fill(null));

        // Place red pieces (top)
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 8; col++) {
                if ((row + col) % 2 === 1) {
                    this.board[row][col] = { color: 'red', isKing: false };
                }
            }
        }

        // Place black pieces (bottom)
        for (let row = 5; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if ((row + col) % 2 === 1) {
                    this.board[row][col] = { color: 'black', isKing: false };
                }
            }
        }
    }

    setupEventListeners() {
        this.canvas.addEventListener('mousedown', this.handleMouseDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handleMouseMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handleMouseUp.bind(this));

        document.getElementById('newGameBtn').addEventListener('click', () => this.newGame());
        document.getElementById('undoBtn').addEventListener('click', () => this.undoMove());
        document.getElementById('saveGameBtn').addEventListener('click', () => this.saveGame());
        document.getElementById('loadGameBtn').addEventListener('click', () => this.loadGame());

        document.querySelectorAll('input[name="gameMode"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                this.gameMode = e.target.value;
            });
        });
    }

    handleMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const col = Math.floor(x / this.squareSize);
        const row = Math.floor(y / this.squareSize);

        if (row >= 0 && row < 8 && col >= 0 && col < 8) {
            const piece = this.board[row][col];

            if (piece && piece.color === this.currentPlayer) {
                this.selectedPiece = { row, col };
                this.validMoves = this.getValidMoves(row, col);

                // Check if there are mandatory captures
                const mandatoryCaptures = this.getMandatoryCaptures(this.currentPlayer);
                if (mandatoryCaptures.length > 0) {
                    // Only allow moves that are captures
                    this.validMoves = this.validMoves.filter(move => move.isCapture);
                }

                this.isDragging = true;
                this.draggedPiece = piece;
                this.mouseX = x;
                this.mouseY = y;
                this.drawBoard();
            }
        }
    }

    handleMouseMove(e) {
        if (this.isDragging) {
            const rect = this.canvas.getBoundingClientRect();
            this.mouseX = e.clientX - rect.left;
            this.mouseY = e.clientY - rect.top;
            this.drawBoard();
        }
    }

    handleMouseUp(e) {
        if (!this.isDragging) return;

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        const col = Math.floor(x / this.squareSize);
        const row = Math.floor(y / this.squareSize);

        // Check if this is a valid move
        const validMove = this.validMoves.find(move => move.row === row && move.col === col);

        if (validMove) {
            this.makeMove(this.selectedPiece.row, this.selectedPiece.col, row, col);
        }

        this.isDragging = false;
        this.draggedPiece = null;
        this.selectedPiece = null;
        this.validMoves = [];
        this.drawBoard();
    }

    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];

        const moves = [];
        const directions = this.getMoveDirections(piece);

        // Regular moves
        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (this.isValidPosition(newRow, newCol) && !this.board[newRow][newCol]) {
                moves.push({ row: newRow, col: newCol, isCapture: false });
            }
        }

        // Capture moves
        const captures = this.getCapturesForPiece(row, col);
        moves.push(...captures);

        return moves;
    }

    getMoveDirections(piece) {
        if (piece.isKing) {
            return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        } else if (piece.color === 'red') {
            return [[1, -1], [1, 1]]; // Move down
        } else {
            return [[-1, -1], [-1, 1]]; // Move up
        }
    }

    getCapturesForPiece(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];

        const captures = [];
        const directions = piece.isKing
            ? [[-1, -1], [-1, 1], [1, -1], [1, 1]]
            : piece.color === 'red'
                ? [[1, -1], [1, 1]]
                : [[-1, -1], [-1, 1]];

        for (const [dr, dc] of directions) {
            const midRow = row + dr;
            const midCol = col + dc;
            const newRow = row + dr * 2;
            const newCol = col + dc * 2;

            if (this.isValidPosition(newRow, newCol) &&
                this.isValidPosition(midRow, midCol)) {

                const midPiece = this.board[midRow][midCol];
                const targetPiece = this.board[newRow][newCol];

                if (midPiece && midPiece.color !== piece.color && !targetPiece) {
                    captures.push({
                        row: newRow,
                        col: newCol,
                        isCapture: true,
                        capturedRow: midRow,
                        capturedCol: midCol
                    });
                }
            }
        }

        return captures;
    }

    getMandatoryCaptures(color) {
        const captures = [];

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === color) {
                    const pieceCaptures = this.getCapturesForPiece(row, col);
                    if (pieceCaptures.length > 0) {
                        captures.push({ row, col, captures: pieceCaptures });
                    }
                }
            }
        }

        return captures;
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    makeMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        if (!piece) return;

        // Save state for undo
        const moveState = {
            board: this.board.map(row => row.map(cell => cell ? {...cell} : null)),
            currentPlayer: this.currentPlayer,
            redTime: this.redTime,
            blackTime: this.blackTime
        };

        // Move the piece
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;

        // Handle capture
        let capturedPiece = null;
        const validMove = this.validMoves.find(move => move.row === toRow && move.col === toCol);
        if (validMove && validMove.isCapture) {
            capturedPiece = this.board[validMove.capturedRow][validMove.capturedCol];
            this.board[validMove.capturedRow][validMove.capturedCol] = null;
            moveState.capturedPiece = { ...capturedPiece, row: validMove.capturedRow, col: validMove.capturedCol };
        }

        // Check for king promotion
        if ((piece.color === 'red' && toRow === 7) || (piece.color === 'black' && toRow === 0)) {
            piece.isKing = true;
        }

        // Add to history
        this.moveHistory.push(moveState);
        this.updateMoveList(fromRow, fromCol, toRow, toCol, capturedPiece !== null);

        // Check for multiple captures
        if (validMove && validMove.isCapture) {
            const additionalCaptures = this.getCapturesForPiece(toRow, toCol);
            if (additionalCaptures.length > 0) {
                // Player can make another capture
                this.selectedPiece = { row: toRow, col: toCol };
                this.validMoves = additionalCaptures;
                this.drawBoard();
                return;
            }
        }

        // Switch player
        this.switchPlayer();
        this.drawBoard();
        this.updateStats();

        // Check for game over
        if (this.checkGameOver()) {
            this.endGame();
            return;
        }

        // AI move
        if (this.gameMode === 'ai' && this.currentPlayer === 'black') {
            setTimeout(() => this.makeAIMove(), 500);
        }
    }

    switchPlayer() {
        this.currentPlayer = this.currentPlayer === 'red' ? 'black' : 'red';
        document.getElementById('currentTurn').textContent =
            this.currentPlayer === 'red' ? "Red's Turn" : "Black's Turn";
    }

    makeAIMove() {
        const bestMove = findBestMove(this.board, this.currentPlayer);

        if (bestMove) {
            this.makeMove(bestMove.fromRow, bestMove.fromCol, bestMove.toRow, bestMove.toCol);
        }
    }

    checkGameOver() {
        const redPieces = this.countPieces('red');
        const blackPieces = this.countPieces('black');

        if (redPieces === 0 || blackPieces === 0) {
            return true;
        }

        // Check if current player has any valid moves
        const hasValidMoves = this.hasAnyValidMoves(this.currentPlayer);
        return !hasValidMoves;
    }

    hasAnyValidMoves(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === color) {
                    const moves = this.getValidMoves(row, col);
                    const mandatoryCaptures = this.getMandatoryCaptures(color);

                    if (mandatoryCaptures.length > 0) {
                        const captureMoves = moves.filter(move => move.isCapture);
                        if (captureMoves.length > 0) return true;
                    } else if (moves.length > 0) {
                        return true;
                    }
                }
            }
        }
        return false;
    }

    endGame() {
        clearInterval(this.timerInterval);
        const winner = this.countPieces('red') > 0 ? 'Red' : 'Black';
        document.getElementById('gameStatus').textContent = `Game Over! ${winner} wins!`;
        document.getElementById('gameStatus').style.color = winner === 'Red' ? '#e74c3c' : '#2c3e50';
    }

    countPieces(color) {
        let count = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.board[row][col] && this.board[row][col].color === color) {
                    count++;
                }
            }
        }
        return count;
    }

    undoMove() {
        if (this.moveHistory.length === 0) return;

        const lastState = this.moveHistory.pop();
        this.board = lastState.board;
        this.currentPlayer = lastState.currentPlayer;
        this.redTime = lastState.redTime;
        this.blackTime = lastState.blackTime;

        this.drawBoard();
        this.updateStats();
        this.updateMoveListDisplay();

        document.getElementById('currentTurn').textContent =
            this.currentPlayer === 'red' ? "Red's Turn" : "Black's Turn";
    }

    updateMoveList(fromRow, fromCol, toRow, toCol, isCapture) {
        const moveNotation = `${String.fromCharCode(65 + fromCol)}${8 - fromRow}${isCapture ? 'x' : '-'}${String.fromCharCode(65 + toCol)}${8 - toRow}`;
        const moveElement = document.createElement('div');
        moveElement.className = 'move-item';
        moveElement.textContent = `${this.moveHistory.length}. ${moveNotation}`;
        document.getElementById('moveList').appendChild(moveElement);
        document.getElementById('moveList').scrollTop = document.getElementById('moveList').scrollHeight;
    }

    updateMoveListDisplay() {
        const moveList = document.getElementById('moveList');
        moveList.innerHTML = '';
        // You would need to store move notations separately to rebuild this properly
    }

    updateStats() {
        document.getElementById('redPieces').textContent = this.countPieces('red');
        document.getElementById('blackPieces').textContent = this.countPieces('black');
        document.getElementById('moveCount').textContent = this.moveHistory.length;
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            if (this.currentPlayer === 'red') {
                this.redTime--;
                if (this.redTime <= 0) {
                    this.redTime = 0;
                    this.endGame();
                }
            } else {
                this.blackTime--;
                if (this.blackTime <= 0) {
                    this.blackTime = 0;
                    this.endGame();
                }
            }

            this.updateTimerDisplay();
        }, 1000);
    }

    updateTimerDisplay() {
        document.getElementById('redTimer').textContent = this.formatTime(this.redTime);
        document.getElementById('blackTimer').textContent = this.formatTime(this.blackTime);
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    newGame() {
        clearInterval(this.timerInterval);
        this.board = [];
        this.currentPlayer = 'red';
        this.selectedPiece = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.redTime = 300;
        this.blackTime = 300;

        this.initializeBoard();
        this.drawBoard();
        this.startTimer();
        this.updateStats();
        this.updateTimerDisplay();

        document.getElementById('moveList').innerHTML = '';
        document.getElementById('gameStatus').textContent = '';
        document.getElementById('currentTurn').textContent = "Red's Turn";
    }

    saveGame() {
        const gameState = {
            board: this.board,
            currentPlayer: this.currentPlayer,
            moveHistory: this.moveHistory,
            redTime: this.redTime,
            blackTime: this.blackTime,
            gameMode: this.gameMode
        };

        saveGameState(gameState);
        document.getElementById('gameStatus').textContent = 'Game saved!';
        setTimeout(() => {
            document.getElementById('gameStatus').textContent = '';
        }, 2000);
    }

    loadGame() {
        const gameState = loadGameState();

        if (gameState) {
            this.board = gameState.board;
            this.currentPlayer = gameState.currentPlayer;
            this.moveHistory = gameState.moveHistory || [];
            this.redTime = gameState.redTime || 300;
            this.blackTime = gameState.blackTime || 300;
            this.gameMode = gameState.gameMode || 'ai';

            this.drawBoard();
            this.updateStats();
            this.updateTimerDisplay();

            document.getElementById('currentTurn').textContent =
                this.currentPlayer === 'red' ? "Red's Turn" : "Black's Turn";
            document.getElementById('gameStatus').textContent = 'Game loaded!';

            setTimeout(() => {
                document.getElementById('gameStatus').textContent = '';
            }, 2000);
        } else {
            document.getElementById('gameStatus').textContent = 'No saved game found!';
            setTimeout(() => {
                document.getElementById('gameStatus').textContent = '';
            }, 2000);
        }
    }

    drawBoard() {
        // Clear canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw squares
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const x = col * this.squareSize;
                const y = row * this.squareSize;

                // Draw square
                this.ctx.fillStyle = (row + col) % 2 === 0 ? '#f0d9b5' : '#b58863';
                this.ctx.fillRect(x, y, this.squareSize, this.squareSize);

                // Highlight valid moves
                if (this.validMoves.some(move => move.row === row && move.col === col)) {
                    this.ctx.fillStyle = 'rgba(0, 255, 0, 0.3)';
                    this.ctx.fillRect(x, y, this.squareSize, this.squareSize);
                }

                // Highlight selected piece
                if (this.selectedPiece && this.selectedPiece.row === row && this.selectedPiece.col === col && !this.isDragging) {
                    this.ctx.fillStyle = 'rgba(255, 255, 0, 0.5)';
                    this.ctx.fillRect(x, y, this.squareSize, this.squareSize);
                }
            }
        }

        // Draw pieces
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && !(this.isDragging && this.selectedPiece &&
                    this.selectedPiece.row === row && this.selectedPiece.col === col)) {
                    this.drawPiece(col * this.squareSize + this.squareSize / 2,
                                   row * this.squareSize + this.squareSize / 2,
                                   piece);
                }
            }
        }

        // Draw dragged piece
        if (this.isDragging && this.draggedPiece) {
            this.drawPiece(this.mouseX, this.mouseY, this.draggedPiece);
        }
    }

    drawPiece(x, y, piece) {
        const radius = this.squareSize * 0.35;

        // Draw piece shadow
        this.ctx.beginPath();
        this.ctx.arc(x + 2, y + 2, radius, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.fill();

        // Draw piece
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);

        const gradient = this.ctx.createRadialGradient(x - radius/3, y - radius/3, 0, x, y, radius);
        if (piece.color === 'red') {
            gradient.addColorStop(0, '#ff6b6b');
            gradient.addColorStop(1, '#c92a2a');
        } else {
            gradient.addColorStop(0, '#495057');
            gradient.addColorStop(1, '#212529');
        }

        this.ctx.fillStyle = gradient;
        this.ctx.fill();

        // Draw border
        this.ctx.strokeStyle = piece.color === 'red' ? '#a61e4d' : '#000';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // Draw king crown
        if (piece.isKing) {
            this.ctx.fillStyle = '#ffd700';
            this.ctx.font = `bold ${this.squareSize * 0.4}px Arial`;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText('♔', x, y);
        }
    }
}

// Initialize game when page loads
let game;
window.addEventListener('load', () => {
    game = new CheckersGame();
});
