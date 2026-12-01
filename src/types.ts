export enum PieceType {
  King = "King",
  Queen = "Queen",
  Rook = "Rook",
  Bishop = "Bishop",
  Knight = "Knight",
  Pawn = "Pawn"
}

export enum Color {
  White = "White",
  Black = "Black"
}

export enum GameStatus {
  Active = "Active",
  Check = "Check",
  Checkmate = "Checkmate",
  Stalemate = "Stalemate",
  Draw = "Draw"
}

export interface Position {
  row: number; // 0-7, 0 = rank 8 (black's back rank), 7 = rank 1 (white's back rank)
  col: number; // 0-7, 0 = file a, 7 = file h
}

export interface Piece {
  id: string;
  type: PieceType;
  color: Color;
  position: Position;
  hasMoved: boolean;
}

export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  capturedPiece?: Piece;
  isCastling?: boolean;
  isEnPassant?: boolean;
  isPromotion?: boolean;
  promotionPieceType?: PieceType;
  castlingRookFrom?: Position;
  castlingRookTo?: Position;
}

export interface MoveRecord {
  move: Move;
  notation: string;
  moveNumber: number;
  color: Color;
}

export interface BoardState {
  pieces: Piece[];
  currentTurn: Color;
  status: GameStatus;
  selectedPosition: Position | null;
  legalMovesForSelected: Position[];
  moveHistory: MoveRecord[];
  capturedPieces: Piece[];
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  promotionPending: { pawn: Piece; to: Position } | null;
}

export function isValidPosition(pos: Position): boolean {
  if (pos === null || pos === undefined) {
    throw new TypeError("Position must not be null or undefined");
  }
  return Number.isInteger(pos.row) && Number.isInteger(pos.col) && pos.row >= 0 && pos.row <= 7 && pos.col >= 0 && pos.col <= 7;
}

export function positionsEqual(a: Position, b: Position): boolean {
  if (a === null || a === undefined) {
    throw new TypeError("Position a must not be null or undefined");
  }
  if (b === null || b === undefined) {
    throw new TypeError("Position b must not be null or undefined");
  }
  return a.row === b.row && a.col === b.col;
}

export function colToFile(col: number): string {
  if (typeof col !== "number") {
    throw new TypeError("col must be a number");
  }
  if (col < 0 || col > 7) {
    throw new Error("col must be between 0 and 7 inclusive");
  }
  return String.fromCharCode(97 + col); // 'a' = 97
}

export function rowToRank(row: number): number {
  if (typeof row !== "number") {
    throw new TypeError("row must be a number");
  }
  if (row < 0 || row > 7) {
    throw new Error("row must be between 0 and 7 inclusive");
  }
  return 8 - row;
}

export function positionToAlgebraic(pos: Position): string {
  if (pos === null || pos === undefined) {
    throw new TypeError("Position must not be null or undefined");
  }
  if (!isValidPosition(pos)) {
    throw new Error(`Position (${pos.row}, ${pos.col}) is out of bounds`);
  }
  return `${colToFile(pos.col)}${rowToRank(pos.row)}`;
}

export function algebraicToPosition(algebraic: string): Position {
  if (typeof algebraic !== "string") {
    throw new TypeError("algebraic must be a string");
  }
  if (algebraic.length !== 2) {
    throw new Error("algebraic notation must be exactly 2 characters");
  }
  const fileChar = algebraic[0].toLowerCase();
  const rankChar = algebraic[1];
  const col = fileChar.charCodeAt(0) - 97;
  const rank = parseInt(rankChar, 10);
  if (isNaN(rank)) {
    throw new Error("rank character must be a digit");
  }
  const row = 8 - rank;
  const pos: Position = { row, col };
  if (!isValidPosition(pos)) {
    throw new Error(`Algebraic notation '${algebraic}' maps to invalid position`);
  }
  return pos;
}

function createPiece(type: PieceType, color: Color, row: number, col: number): Piece {
  return {
    id: `${color}-${type}-${row}-${col}-${Math.random().toString(36).slice(2)}`,
    type,
    color,
    position: { row, col },
    hasMoved: false
  };
}

export function createInitialBoard(): BoardState {
  const pieces: Piece[] = [];

  // Back rank piece order: Rook, Knight, Bishop, Queen, King, Bishop, Knight, Rook
  const backRankOrder: PieceType[] = [
    PieceType.Rook,
    PieceType.Knight,
    PieceType.Bishop,
    PieceType.Queen,
    PieceType.King,
    PieceType.Bishop,
    PieceType.Knight,
    PieceType.Rook
  ];

  // Black back rank: row 0
  for (let col = 0; col <= 7; col++) {
    pieces.push(createPiece(backRankOrder[col], Color.Black, 0, col));
  }

  // Black pawns: row 1
  for (let col = 0; col <= 7; col++) {
    pieces.push(createPiece(PieceType.Pawn, Color.Black, 1, col));
  }

  // White pawns: row 6
  for (let col = 0; col <= 7; col++) {
    pieces.push(createPiece(PieceType.Pawn, Color.White, 6, col));
  }

  // White back rank: row 7
  for (let col = 0; col <= 7; col++) {
    pieces.push(createPiece(backRankOrder[col], Color.White, 7, col));
  }

  return {
    pieces,
    currentTurn: Color.White,
    status: GameStatus.Active,
    selectedPosition: null,
    legalMovesForSelected: [],
    moveHistory: [],
    capturedPieces: [],
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    promotionPending: null
  };
}

export function getPieceAt(pieces: Piece[], position: Position): Piece | null {
  if (pieces === null || pieces === undefined) {
    throw new TypeError("pieces array must not be null or undefined");
  }
  if (position === null || position === undefined) {
    throw new TypeError("position must not be null or undefined");
  }
  const found = pieces.find(
    (p) => p.position.row === position.row && p.position.col === position.col
  );
  return found !== undefined ? found : null;
}

export function getPieceById(pieces: Piece[], id: string): Piece | null {
  if (pieces === null || pieces === undefined) {
    throw new TypeError("pieces array must not be null or undefined");
  }
  if (typeof id !== "string") {
    throw new TypeError("id must be a string");
  }
  const found = pieces.find((p) => p.id === id);
  return found !== undefined ? found : null;
}

export function getOpponentColor(color: Color): Color {
  if (color === null || color === undefined) {
    throw new TypeError("color must not be null or undefined");
  }
  return color === Color.White ? Color.Black : Color.White;
}

export function clonePiece(piece: Piece): Piece {
  if (piece === null || piece === undefined) {
    throw new TypeError("piece must not be null or undefined");
  }
  return {
    ...piece,
    position: { ...piece.position }
  };
}

export function clonePieces(pieces: Piece[]): Piece[] {
  if (pieces === null || pieces === undefined) {
    throw new TypeError("pieces array must not be null or undefined");
  }
  return pieces.map(clonePiece);
}

export function cloneBoardState(state: BoardState): BoardState {
  if (state === null || state === undefined) {
    throw new TypeError("state must not be null or undefined");
  }
  return {
    ...state,
    pieces: clonePieces(state.pieces),
    selectedPosition: state.selectedPosition ? { ...state.selectedPosition } : null,
    legalMovesForSelected: state.legalMovesForSelected.map((p) => ({ ...p })),
    moveHistory: state.moveHistory.map((mr) => ({
      ...mr,
      move: {
        ...mr.move,
        from: { ...mr.move.from },
        to: { ...mr.move.to },
        piece: clonePiece(mr.move.piece),
        capturedPiece: mr.move.capturedPiece ? clonePiece(mr.move.capturedPiece) : undefined,
        castlingRookFrom: mr.move.castlingRookFrom ? { ...mr.move.castlingRookFrom } : undefined,
        castlingRookTo: mr.move.castlingRookTo ? { ...mr.move.castlingRookTo } : undefined
      }
    })),
    capturedPieces: clonePieces(state.capturedPieces),
    enPassantTarget: state.enPassantTarget ? { ...state.enPassantTarget } : null,
    promotionPending: state.promotionPending
      ? {
          pawn: clonePiece(state.promotionPending.pawn),
          to: { ...state.promotionPending.to }
        }
      : null
  };
}