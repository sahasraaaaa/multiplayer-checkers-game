// Minimax algorithm with alpha-beta pruning for Checkers AI

class CheckersAI {
    constructor() {
        this.maxDepth = 6; // Adjust for difficulty (higher = stronger but slower)
        this.evaluationCache = new Map();
    }

    // Evaluation weights
    static WEIGHTS = {
        PIECE: 100,
        KING: 200,
        BACK_ROW: 10,
        MIDDLE_CONTROL: 15,
        EDGE_PENALTY: -5,
        SAFE_PIECE: 5,
        VULNERABLE_PIECE: -10,
        MOVE_ADVANTAGE: 10
    };

    evaluateBoard(board, color) {
        const cacheKey = this.getBoardHash(board, color);
        if (this.evaluationCache.has(cacheKey)) {
            return this.evaluationCache.get(cacheKey);
        }

        let score = 0;
        const opponent = color === 'black' ? 'red' : 'black';

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (!piece) continue;

                const multiplier = piece.color === color ? 1 : -1;

                // Basic piece value
                if (piece.isKing) {
                    score += CheckersAI.WEIGHTS.KING * multiplier;
                } else {
                    score += CheckersAI.WEIGHTS.PIECE * multiplier;
                }

                // Positional scoring
                if (piece.color === color) {
                    // Back row bonus (protection)
                    if ((piece.color === 'black' && row === 7) || (piece.color === 'red' && row === 0)) {
                        score += CheckersAI.WEIGHTS.BACK_ROW;
                    }

                    // Middle control bonus
                    if (row >= 2 && row <= 5 && col >= 2 && col <= 5) {
                        score += CheckersAI.WEIGHTS.MIDDLE_CONTROL;
                    }

                    // Edge penalty
                    if (col === 0 || col === 7) {
                        score += CheckersAI.WEIGHTS.EDGE_PENALTY;
                    }

                    // Advancement bonus (for non-kings)
                    if (!piece.isKing) {
                        const advancementBonus = piece.color === 'black' ? (7 - row) * 2 : row * 2;
                        score += advancementBonus;
                    }

                    // Safety evaluation
                    if (this.isPieceSafe(board, row, col)) {
                        score += CheckersAI.WEIGHTS.SAFE_PIECE;
                    } else if (this.isPieceVulnerable(board, row, col)) {
                        score += CheckersAI.WEIGHTS.VULNERABLE_PIECE;
                    }
                }
            }
        }

        // Mobility advantage
        const playerMoves = this.getAllPossibleMoves(board, color).length;
        const opponentMoves = this.getAllPossibleMoves(board, opponent).length;
        score += (playerMoves - opponentMoves) * CheckersAI.WEIGHTS.MOVE_ADVANTAGE;

        this.evaluationCache.set(cacheKey, score);
        return score;
    }

    getBoardHash(board, color) {
        let hash = color;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece) {
                    hash += `${row}${col}${piece.color}${piece.isKing ? 'K' : 'P'}`;
                }
            }
        }
        return hash;
    }

    isPieceSafe(board, row, col) {
        const piece = board[row][col];
        if (!piece) return false;

        // Check if piece can be captured
        const opponent = piece.color === 'black' ? 'red' : 'black';
        const captureDirections = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

        for (const [dr, dc] of captureDirections) {
            const attackRow = row - dr;
            const attackCol = col - dc;
            const landRow = row + dr;
            const landCol = col + dc;

            if (this.isValidPosition(attackRow, attackCol) &&
                this.isValidPosition(landRow, landCol)) {

                const attacker = board[attackRow][attackCol];
                const landSquare = board[landRow][landCol];

                if (attacker && attacker.color === opponent && !landSquare) {
                    const canAttack = attacker.isKing ||
                        (attacker.color === 'red' && dr > 0) ||
                        (attacker.color === 'black' && dr < 0);

                    if (canAttack) return false;
                }
            }
        }

        return true;
    }

    isPieceVulnerable(board, row, col) {
        return !this.isPieceSafe(board, row, col);
    }

    isValidPosition(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    getAllPossibleMoves(board, color) {
        const moves = [];
        const mandatoryCaptures = this.getMandatoryCaptures(board, color);

        if (mandatoryCaptures.length > 0) {
            return mandatoryCaptures;
        }

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.color === color) {
                    const pieceMoves = this.getMovesForPiece(board, row, col);
                    moves.push(...pieceMoves);
                }
            }
        }

        return moves;
    }

    getMandatoryCaptures(board, color) {
        const captures = [];

        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = board[row][col];
                if (piece && piece.color === color) {
                    const pieceCaptures = this.getCapturesForPiece(board, row, col);
                    captures.push(...pieceCaptures);
                }
            }
        }

        return captures;
    }

    getMovesForPiece(board, row, col) {
        const piece = board[row][col];
        if (!piece) return [];

        const moves = [];
        const directions = this.getMoveDirections(piece);

        // Regular moves
        for (const [dr, dc] of directions) {
            const newRow = row + dr;
            const newCol = col + dc;

            if (this.isValidPosition(newRow, newCol) && !board[newRow][newCol]) {
                moves.push({
                    fromRow: row,
                    fromCol: col,
                    toRow: newRow,
                    toCol: newCol,
                    isCapture: false
                });
            }
        }

        return moves;
    }

    getCapturesForPiece(board, row, col) {
        const piece = board[row][col];
        if (!piece) return [];

        const captures = [];
        const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

        for (const [dr, dc] of directions) {
            const midRow = row + dr;
            const midCol = col + dc;
            const newRow = row + dr * 2;
            const newCol = col + dc * 2;

            if (this.isValidPosition(newRow, newCol) &&
                this.isValidPosition(midRow, midCol)) {

                const midPiece = board[midRow][midCol];
                const targetPiece = board[newRow][newCol];

                if (midPiece && midPiece.color !== piece.color && !targetPiece) {
                    const canCapture = piece.isKing ||
                        (piece.color === 'red' && dr > 0) ||
                        (piece.color === 'black' && dr < 0);

                    if (canCapture) {
                        captures.push({
                            fromRow: row,
                            fromCol: col,
                            toRow: newRow,
                            toCol: newCol,
                            isCapture: true,
                            capturedRow: midRow,
                            capturedCol: midCol
                        });
                    }
                }
            }
        }

        return captures;
    }

    getMoveDirections(piece) {
        if (piece.isKing) {
            return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
        } else if (piece.color === 'red') {
            return [[1, -1], [1, 1]];
        } else {
            return [[-1, -1], [-1, 1]];
        }
    }

    minimax(board, depth, alpha, beta, maximizingPlayer, color) {
        // Terminal conditions
        if (depth === 0) {
            return { score: this.evaluateBoard(board, color), move: null };
        }

        const currentColor = maximizingPlayer ? color : (color === 'black' ? 'red' : 'black');
        const possibleMoves = this.getAllPossibleMoves(board, currentColor);

        // Game over check
        if (possibleMoves.length === 0) {
            return {
                score: maximizingPlayer ? -100000 : 100000,
                move: null
            };
        }

        let bestMove = null;

        if (maximizingPlayer) {
            let maxScore = -Infinity;

            for (const move of possibleMoves) {
                const newBoard = this.applyMove(board, move);
                const result = this.minimax(newBoard, depth - 1, alpha, beta, false, color);

                if (result.score > maxScore) {
                    maxScore = result.score;
                    bestMove = move;
                }

                alpha = Math.max(alpha, maxScore);
                if (beta <= alpha) {
                    break; // Beta cutoff
                }
            }

            return { score: maxScore, move: bestMove };
        } else {
            let minScore = Infinity;

            for (const move of possibleMoves) {
                const newBoard = this.applyMove(board, move);
                const result = this.minimax(newBoard, depth - 1, alpha, beta, true, color);

                if (result.score < minScore) {
                    minScore = result.score;
                    bestMove = move;
                }

                beta = Math.min(beta, minScore);
                if (beta <= alpha) {
                    break; // Alpha cutoff
                }
            }

            return { score: minScore, move: bestMove };
        }
    }

    applyMove(board, move) {
        // Deep copy board
        const newBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));

        const piece = newBoard[move.fromRow][move.fromCol];
        newBoard[move.toRow][move.toCol] = piece;
        newBoard[move.fromRow][move.fromCol] = null;

        // Handle capture
        if (move.isCapture) {
            newBoard[move.capturedRow][move.capturedCol] = null;
        }

        // King promotion
        if ((piece.color === 'red' && move.toRow === 7) ||
            (piece.color === 'black' && move.toRow === 0)) {
            piece.isKing = true;
        }

        return newBoard;
    }

    findBestMove(board, color) {
        this.evaluationCache.clear();

        const result = this.minimax(board, this.maxDepth, -Infinity, Infinity, true, color);
        return result.move;
    }
}

// Global AI instance
const ai = new CheckersAI();

// Helper function for game.js
function findBestMove(board, color) {
    return ai.findBestMove(board, color);
}
