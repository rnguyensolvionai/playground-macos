// bloom-deps:

import { Color, Piece, PieceType, Position } from "./types";

// ─── Helpers ────────────────────────────────────────────────────────────────

function generateId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  }
}

function makePiece(type: PieceType, color: Color, row: number, col: number): Piece {
  if (typeof row !== "number" || typeof col !== "number") {
    throw new TypeError("row and col must be numbers");
  }
  if (row < 0 || row > 7 || col < 0 || col > 7) {
    throw new Error(`Position (${row}, ${col}) is out of board bounds`);
  }
  return {
    id: generateId(),
    type,
    color,
    position: { row, col },
    hasMoved: false,
  };
}

// ─── Board Type ──────────────────────────────────────────────────────────────

export type Board = (Piece | null)[][];

// ─── Board Creation ──────────────────────────────────────────────────────────

/**
 * Create the standard 8×8 starting board with all 32 pieces in their
 * correct initial positions.
 *
 * Row 0 = rank 8 (Black's back rank)
 * Row 7 = rank 1 (White's back rank)
 */
export function createInitialBoard(): Board {
  try {
    const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));

    const backRankOrder: PieceType[] = [
      PieceType.Rook,
      PieceType.Knight,
      PieceType.Bishop,
      PieceType.Queen,
      PieceType.King,
      PieceType.Bishop,
      PieceType.Knight,
      PieceType.Rook,
    ];

    // Black back rank — row 0
    for (let col = 0; col <= 7; col++) {
      const piece = makePiece(backRankOrder[col], Color.Black, 0, col);
      board[0][col] = piece;
    }

    // Black pawns — row 1
    for (let col = 0; col <= 7; col++) {
      board[1][col] = makePiece(PieceType.Pawn, Color.Black, 1, col);
    }

    // White pawns — row 6
    for (let col = 0; col <= 7; col++) {
      board[6][col] = makePiece(PieceType.Pawn, Color.White, 6, col);
    }

    // White back rank — row 7
    for (let col = 0; col <= 7; col++) {
      const piece = makePiece(backRankOrder[col], Color.White, 7, col);
      board[7][col] = piece;
    }

    return board;
  } catch (error) {
    if (error instanceof TypeError || error instanceof Error) {
      throw error;
    }
    throw new Error("Failed to create initial board: " + String(error));
  }
}

// ─── Piece Accessors ─────────────────────────────────────────────────────────

/**
 * Get the piece at the given position, or null if the square is empty.
 * Returns null (not undefined) when nothing is found.
 */
export function getPieceAt(board: Board, position: Position): Piece | null {
  if (!board || !position) {
    throw new TypeError("board and position are required");
  }
  if (typeof position.row !== "number" || typeof position.col !== "number") {
    throw new TypeError("position.row and position.col must be numbers");
  }
  if (
    position.row < 0 ||
    position.row > 7 ||
    position.col < 0 ||
    position.col > 7
  ) {
    return null;
  }

  const row = board[position.row];
  if (row === undefined || row === null) {
    return null;
  }

  const cell = row[position.col];
  if (cell === undefined) {
    return null;
  }
  return cell;
}

/**
 * Return a new board with the piece placed at the given position.
 * Does not mutate the original board.
 */
export function setPieceAt(
  board: Board,
  position: Position,
  piece: Piece | null
): Board {
  if (!board || !position) {
    throw new TypeError("board and position are required");
  }
  if (typeof position.row !== "number" || typeof position.col !== "number") {
    throw new TypeError("position.row and position.col must be numbers");
  }
  if (
    position.row < 0 ||
    position.row > 7 ||
    position.col < 0 ||
    position.col > 7
  ) {
    throw new Error(
      `Position (${position.row}, ${position.col}) is out of board bounds`
    );
  }

  const newBoard = cloneBoard(board);
  newBoard[position.row][position.col] = piece;
  return newBoard;
}

// ─── Board Cloning ───────────────────────────────────────────────────────────

/**
 * Deep-clone a board so mutations to the clone never affect the original.
 */
export function cloneBoard(board: Board): Board {
  if (!board) {
    throw new TypeError("board is required");
  }
  return board.map((row) => {
    if (!row) {
      return Array(8).fill(null);
    }
    return row.map((cell) => {
      if (cell === null || cell === undefined) {
        return null;
      }
      // Deep-clone the piece
      return {
        ...cell,
        position: { ...cell.position },
      };
    });
  });
}

// ─── Algebraic Notation Conversion ───────────────────────────────────────────

/**
 * Convert algebraic notation (e.g. "e4") to board array indices.
 *
 * File 'a' → col 0 … file 'h' → col 7
 * Rank '8' → row 0 … rank '1' → row 7
 *
 * Returns null if the notation is invalid.
 */
export function algebraicToPosition(notation: string): Position | null {
  if (typeof notation !== "string") {
    throw new TypeError("notation must be a string");
  }

  const trimmed = notation.trim().toLowerCase();
  if (trimmed.length !== 2) {
    return null;
  }

  const fileChar = trimmed[0];
  const rankChar = trimmed[1];

  const col = fileChar.charCodeAt(0) - "a".charCodeAt(0);
  const rank = parseInt(rankChar, 10);

  if (isNaN(rank)) {
    return null;
  }

  // col must be 0–7, rank must be 1–8
  if (col < 0 || col > 7) {
    return null;
  }
  if (rank < 1 || rank > 8) {
    return null;
  }

  const row = 8 - rank; // rank 8 → row 0, rank 1 → row 7

  return { row, col };
}

/**
 * Convert board array indices to algebraic notation (e.g. {row:6, col:4} → "e2").
 *
 * Returns null if the position is out of bounds.
 */
export function positionToAlgebraic(position: Position): string | null {
  if (!position) {
    throw new TypeError("position is required");
  }
  if (typeof position.row !== "number" || typeof position.col !== "number") {
    throw new TypeError("position.row and position.col must be numbers");
  }

  if (
    position.row < 0 ||
    position.row > 7 ||
    position.col < 0 ||
    position.col > 7
  ) {
    return null;
  }

  const file = String.fromCharCode("a".charCodeAt(0) + position.col);
  const rank = String(8 - position.row);

  return file + rank;
}

// ─── Utility: Count pieces on a board ────────────────────────────────────────

/**
 * Return all pieces currently on the board as a flat array.
 */
export function getAllPieces(board: Board): Piece[] {
  if (!board) {
    throw new TypeError("board is required");
  }
  const pieces: Piece[] = [];
  for (let row = 0; row <= 7; row++) {
    const boardRow = board[row];
    if (!boardRow) continue;
    for (let col = 0; col <= 7; col++) {
      const cell = boardRow[col];
      if (cell !== null && cell !== undefined) {
        pieces.push(cell);
      }
    }
  }
  return pieces;
}

/**
 * Return true if the given position is within the 8×8 board.
 */
export function isValidPosition(position: Position): boolean {
  if (!position) return false;
  return (
    typeof position.row === "number" &&
    typeof position.col === "number" &&
    position.row >= 0 &&
    position.row <= 7 &&
    position.col >= 0 &&
    position.col <= 7
  );
}