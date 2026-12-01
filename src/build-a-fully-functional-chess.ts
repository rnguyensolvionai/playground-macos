// bloom-deps:

export type Color = 'white' | 'black';

export interface Square {
  row: number;
  col: number;
}

export abstract class Piece {
  public readonly color: Color;
  public position: Square;

  constructor(color: Color, position: Square) {
    if (color !== 'white' && color !== 'black') {
      throw new TypeError('Piece color must be "white" or "black"');
    }
    this.color = color;
    this.position = { ...position };
  }

  abstract getMoves(board: Board): Square[];
  abstract clone(): Piece;

  protected isEnemy(piece: Piece | null): boolean {
    if (piece === null) return false;
    return piece.color !== this.color;
  }

  protected inBounds(row: number, col: number): boolean {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }
}

export class King extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const directions = [
      [-1, -1], [-1, 0], [-1, 1],
      [0, -1],           [0, 1],
      [1, -1],  [1, 0],  [1, 1],
    ];
    for (const [dr, dc] of directions) {
      const r = this.position.row + dr;
      const c = this.position.col + dc;
      if (!this.inBounds(r, c)) continue;
      const target = board.getPiece(r, c);
      if (target === null || this.isEnemy(target)) {
        moves.push({ row: r, col: c });
      }
    }
    return moves;
  }

  clone(): King {
    return new King(this.color, { ...this.position });
  }
}

export class Queen extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const directions = [
      [-1, 0], [1, 0], [0, -1], [0, 1],
      [-1, -1], [-1, 1], [1, -1], [1, 1],
    ];
    for (const [dr, dc] of directions) {
      let r = this.position.row + dr;
      let c = this.position.col + dc;
      while (this.inBounds(r, c)) {
        const target = board.getPiece(r, c);
        if (target === null) {
          moves.push({ row: r, col: c });
        } else {
          if (this.isEnemy(target)) {
            moves.push({ row: r, col: c });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  clone(): Queen {
    return new Queen(this.color, { ...this.position });
  }
}

export class Rook extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of directions) {
      let r = this.position.row + dr;
      let c = this.position.col + dc;
      while (this.inBounds(r, c)) {
        const target = board.getPiece(r, c);
        if (target === null) {
          moves.push({ row: r, col: c });
        } else {
          if (this.isEnemy(target)) {
            moves.push({ row: r, col: c });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  clone(): Rook {
    return new Rook(this.color, { ...this.position });
  }
}

export class Bishop extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const directions = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of directions) {
      let r = this.position.row + dr;
      let c = this.position.col + dc;
      while (this.inBounds(r, c)) {
        const target = board.getPiece(r, c);
        if (target === null) {
          moves.push({ row: r, col: c });
        } else {
          if (this.isEnemy(target)) {
            moves.push({ row: r, col: c });
          }
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return moves;
  }

  clone(): Bishop {
    return new Bishop(this.color, { ...this.position });
  }
}

export class Knight extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const offsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2],  [1, 2],  [2, -1],  [2, 1],
    ];
    for (const [dr, dc] of offsets) {
      const r = this.position.row + dr;
      const c = this.position.col + dc;
      if (!this.inBounds(r, c)) continue;
      const target = board.getPiece(r, c);
      if (target === null || this.isEnemy(target)) {
        moves.push({ row: r, col: c });
      }
    }
    return moves;
  }

  clone(): Knight {
    return new Knight(this.color, { ...this.position });
  }
}

export class Pawn extends Piece {
  constructor(color: Color, position: Square) {
    super(color, position);
  }

  getMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const direction = this.color === 'white' ? -1 : 1;
    const startRow = this.color === 'white' ? 6 : 1;
    const r = this.position.row;
    const c = this.position.col;

    // Single step forward
    const oneAhead = r + direction;
    if (this.inBounds(oneAhead, c) && board.getPiece(oneAhead, c) === null) {
      moves.push({ row: oneAhead, col: c });

      // Double step from starting row
      const twoAhead = r + 2 * direction;
      if (r === startRow && this.inBounds(twoAhead, c) && board.getPiece(twoAhead, c) === null) {
        moves.push({ row: twoAhead, col: c });
      }
    }

    // Diagonal captures
    for (const dc of [-1, 1]) {
      const captureCol = c + dc;
      if (this.inBounds(oneAhead, captureCol)) {
        const target = board.getPiece(oneAhead, captureCol);
        if (target !== null && this.isEnemy(target)) {
          moves.push({ row: oneAhead, col: captureCol });
        }
      }
    }

    return moves;
  }

  clone(): Pawn {
    return new Pawn(this.color, { ...this.position });
  }
}

export class Board {
  private grid: (Piece | null)[][];

  constructor() {
    this.grid = Array.from({ length: 8 }, () => Array(8).fill(null));
  }

  static createInitial(): Board {
    const board = new Board();

    // Black pieces (top)
    board.setPiece(0, 0, new Rook('black', { row: 0, col: 0 }));
    board.setPiece(0, 1, new Knight('black', { row: 0, col: 1 }));
    board.setPiece(0, 2, new Bishop('black', { row: 0, col: 2 }));
    board.setPiece(0, 3, new Queen('black', { row: 0, col: 3 }));
    board.setPiece(0, 4, new King('black', { row: 0, col: 4 }));
    board.setPiece(0, 5, new Bishop('black', { row: 0, col: 5 }));
    board.setPiece(0, 6, new Knight('black', { row: 0, col: 6 }));
    board.setPiece(0, 7, new Rook('black', { row: 0, col: 7 }));
    for (let c = 0; c < 8; c++) {
      board.setPiece(1, c, new Pawn('black', { row: 1, col: c }));
    }

    // White pieces (bottom)
    for (let c = 0; c < 8; c++) {
      board.setPiece(6, c, new Pawn('white', { row: 6, col: c }));
    }
    board.setPiece(7, 0, new Rook('white', { row: 7, col: 0 }));
    board.setPiece(7, 1, new Knight('white', { row: 7, col: 1 }));
    board.setPiece(7, 2, new Bishop('white', { row: 7, col: 2 }));
    board.setPiece(7, 3, new Queen('white', { row: 7, col: 3 }));
    board.setPiece(7, 4, new King('white', { row: 7, col: 4 }));
    board.setPiece(7, 5, new Bishop('white', { row: 7, col: 5 }));
    board.setPiece(7, 6, new Knight('white', { row: 7, col: 6 }));
    board.setPiece(7, 7, new Rook('white', { row: 7, col: 7 }));

    return board;
  }

  getPiece(row: number, col: number): Piece | null {
    if (row < 0 || row >= 8 || col < 0 || col >= 8) return null;
    return this.grid[row][col];
  }

  setPiece(row: number, col: number, piece: Piece | null): void {
    if (row < 0 || row >= 8 || col < 0 || col >= 8) {
      throw new Error(`Position (${row}, ${col}) is out of bounds`);
    }
    this.grid[row][col] = piece;
    if (piece !== null) {
      piece.position = { row, col };
    }
  }

  clone(): Board {
    const newBoard = new Board();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.grid[r][c];
        if (piece !== null) {
          const cloned = piece.clone();
          newBoard.grid[r][c] = cloned;
          cloned.position = { row: r, col: c };
        }
      }
    }
    return newBoard;
  }

  findKing(color: Color): Square | null {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.grid[r][c];
        if (piece !== null && piece instanceof King && piece.color === color) {
          return { row: r, col: c };
        }
      }
    }
    return null;
  }

  isSquareAttackedBy(square: Square, attackerColor: Color): boolean {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.grid[r][c];
        if (piece === null) continue;
        if (piece.color !== attackerColor) continue;
        const moves = piece.getMoves(this);
        for (const move of moves) {
          if (move.row === square.row && move.col === square.col) {
            return true;
          }
        }
      }
    }
    return false;
  }

  isInCheck(color: Color): boolean {
    const kingSquare = this.findKing(color);
    if (kingSquare === null) return false;
    const opponentColor: Color = color === 'white' ? 'black' : 'white';
    return this.isSquareAttackedBy(kingSquare, opponentColor);
  }

  getAllPieces(color: Color): Piece[] {
    const pieces: Piece[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.grid[r][c];
        if (piece !== null && piece.color === color) {
          pieces.push(piece);
        }
      }
    }
    return pieces;
  }
}

export interface Move {
  from: Square;
  to: Square;
  piece: Piece;
  captured: Piece | null;
}

export type GameStatus = 'active' | 'check' | 'checkmate' | 'stalemate';

export class Game {
  private board: Board;
  private currentTurn: Color;
  private status: GameStatus;
  private moveHistory: Move[];

  constructor() {
    this.board = Board.createInitial();
    this.currentTurn = 'white';
    this.status = 'active';
    this.moveHistory = [];
    this.updateStatus();
  }

  getBoard(): Board {
    return this.board;
  }

  getCurrentTurn(): Color {
    return this.currentTurn;
  }

  getStatus(): GameStatus {
    return this.status;
  }

  getMoveHistory(): Move[] {
    return [...this.moveHistory];
  }

  getLegalMoves(from: Square): Square[] {
    const piece = this.board.getPiece(from.row, from.col);
    if (piece === null) return [];
    if (piece.color !== this.currentTurn) return [];

    const candidateMoves = piece.getMoves(this.board);
    const legalMoves: Square[] = [];

    for (const to of candidateMoves) {
      if (this.wouldLeaveKingInCheck(from, to)) continue;
      legalMoves.push(to);
    }

    return legalMoves;
  }

  private wouldLeaveKingInCheck(from: Square, to: Square): boolean {
    const simulatedBoard = this.board.clone();
    const movingPiece = simulatedBoard.getPiece(from.row, from.col);
    if (movingPiece === null) return true;

    simulatedBoard.setPiece(to.row, to.col, movingPiece);
    simulatedBoard.setPiece(from.row, from.col, null);

    return simulatedBoard.isInCheck(movingPiece.color);
  }

  makeMove(from: Square, to: Square): boolean {
    if (this.status === 'checkmate' || this.status === 'stalemate') {
      return false;
    }

    const piece = this.board.getPiece(from.row, from.col);
    if (piece === null) return false;
    if (piece.color !== this.currentTurn) return false;

    const legalMoves = this.getLegalMoves(from);
    const isLegal = legalMoves.some(m => m.row === to.row && m.col === to.col);
    if (!isLegal) return false;

    const captured = this.board.getPiece(to.row, to.col);

    const move: Move = {
      from: { ...from },
      to: { ...to },
      piece,
      captured: captured !== null ? captured : null,
    };

    this.board.setPiece(to.row, to.col, piece);
    this.board.setPiece(from.row, from.col, null);

    // Pawn promotion: auto-promote to Queen
    if (piece instanceof Pawn) {
      const promotionRow = piece.color === 'white' ? 0 : 7;
      if (to.row === promotionRow) {
        this.board.setPiece(to.row, to.col, new Queen(piece.color, { row: to.row, col: to.col }));
      }
    }

    this.moveHistory.push(move);
    this.currentTurn = this.currentTurn === 'white' ? 'black' : 'white';
    this.updateStatus();

    return true;
  }

  private updateStatus(): void {
    const inCheck = this.board.isInCheck(this.currentTurn);
    const hasLegalMoves = this.hasAnyLegalMoves(this.currentTurn);

    if (inCheck && !hasLegalMoves) {
      this.status = 'checkmate';
    } else if (!inCheck && !hasLegalMoves) {
      this.status = 'stalemate';
    } else if (inCheck) {
      this.status = 'check';
    } else {
      this.status = 'active';
    }
  }

  private hasAnyLegalMoves(color: Color): boolean {
    const pieces = this.board.getAllPieces(color);
    for (const piece of pieces) {
      const candidateMoves = piece.getMoves(this.board);
      for (const to of candidateMoves) {
        if (!this.wouldLeaveKingInCheck(piece.position, to)) {
          return true;
        }
      }
    }
    return false;
  }

  isCheck(): boolean {
    return this.status === 'check';
  }

  isCheckmate(): boolean {
    return this.status === 'checkmate';
  }

  isStalemate(): boolean {
    return this.status === 'stalemate';
  }

  reset(): void {
    this.board = Board.createInitial();
    this.currentTurn = 'white';
    this.status = 'active';
    this.moveHistory = [];
    this.updateStatus();
  }
}

export {
  Board as default,
};

export type { Square as ChessSquare };