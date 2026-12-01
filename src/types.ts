export enum PieceType {
  King = "king",
  Queen = "queen",
  Rook = "rook",
  Bishop = "bishop",
  Knight = "knight",
  Pawn = "pawn"
}

export enum Color {
  White = "white",
  Black = "black"
}

export enum GameStatus {
  Active = "active",
  Check = "check",
  Checkmate = "checkmate",
  Stalemate = "stalemate",
  Draw = "draw"
}

export enum DrawReason {
  Stalemate = "stalemate",
  InsufficientMaterial = "insufficient_material",
  ThreefoldRepetition = "threefold_repetition",
  FiftyMoveRule = "fifty_move_rule",
  Agreement = "agreement"
}

export interface Position {
  row: number; // 0-7, 0 = rank 8 (top for black), 7 = rank 1 (bottom for white)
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
  capturedPiece: Piece | null;
  isCastling: boolean;
  isEnPassant: boolean;
  isPromotion: boolean;
  promotionPieceType: PieceType | null;
  castlingRookFrom: Position | null;
  castlingRookTo: Position | null;
}

export interface MoveHistoryEntry {
  move: Move;
  boardSnapshot: (Piece | null)[][];
  gameStatus: GameStatus;
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  algebraicNotation: string;
  positionHash: string;
}

export interface CapturedPieces {
  [Color.White]: Piece[];
  [Color.Black]: Piece[];
}

export interface GameState {
  board: (Piece | null)[][];
  currentTurn: Color;
  gameStatus: GameStatus;
  drawReason: DrawReason | null;
  selectedPosition: Position | null;
  legalMovesForSelected: Position[];
  capturedPieces: CapturedPieces;
  moveHistory: MoveHistoryEntry[];
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  positionHistory: string[];
  winner: Color | null;
  promotionPending: Position | null;
}

export interface PromotionChoice {
  position: Position;
  color: Color;
  pieceType: PieceType;
}

export type Board = (Piece | null)[][];

export type MoveResult =
  | { success: true; newState: GameState }
  | { success: false; reason: string };

export interface ChessError {
  code: string;
  message: string;
}

export function isValidPosition(position: unknown): position is Position {
  if (typeof position !== "object" || position === null) {
    return false;
  }
  const pos = position as Record<string, unknown>;
  if (typeof pos["row"] !== "number" || typeof pos["col"] !== "number") {
    return false;
  }
  if (!Number.isInteger(pos["row"]) || !Number.isInteger(pos["col"])) {
    return false;
  }
  return pos["row"] >= 0 && pos["row"] <= 7 && pos["col"] >= 0 && pos["col"] <= 7;
}

export function isValidPieceType(value: unknown): value is PieceType {
  if (typeof value !== "string") {
    return false;
  }
  return Object.values(PieceType).includes(value as PieceType);
}

export function isValidColor(value: unknown): value is Color {
  if (typeof value !== "string") {
    return false;
  }
  return Object.values(Color).includes(value as Color);
}

export function assertPosition(value: unknown): Position {
  if (!isValidPosition(value)) {
    throw new TypeError(
      `Expected a valid Position with row and col in range [0,7], got: ${JSON.stringify(value)}`
    );
  }
  return value;
}

export function assertPieceType(value: unknown): PieceType {
  if (!isValidPieceType(value)) {
    throw new TypeError(
      `Expected a valid PieceType, got: ${JSON.stringify(value)}`
    );
  }
  return value;
}

export function assertColor(value: unknown): Color {
  if (!isValidColor(value)) {
    throw new TypeError(
      `Expected a valid Color ('white' | 'black'), got: ${JSON.stringify(value)}`
    );
  }
  return value;
}

export function getOpponentColor(color: Color): Color {
  return color === Color.White ? Color.Black : Color.White;
}

export function positionsEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function createInitialCapturedPieces(): CapturedPieces {
  return {
    [Color.White]: [],
    [Color.Black]: []
  };
}

export function createMove(
  from: Position,
  to: Position,
  piece: Piece,
  capturedPiece: Piece | null = null,
  isCastling = false,
  isEnPassant = false,
  isPromotion = false,
  promotionPieceType: PieceType | null = null,
  castlingRookFrom: Position | null = null,
  castlingRookTo: Position | null = null
): Move {
  if (!isValidPosition(from)) {
    throw new TypeError(`Invalid 'from' position: ${JSON.stringify(from)}`);
  }
  if (!isValidPosition(to)) {
    throw new TypeError(`Invalid 'to' position: ${JSON.stringify(to)}`);
  }
  if (typeof piece !== "object" || piece === null) {
    throw new TypeError("Piece must be a non-null object");
  }
  if (isPromotion && promotionPieceType !== null && !isValidPieceType(promotionPieceType)) {
    throw new TypeError(`Invalid promotion piece type: ${JSON.stringify(promotionPieceType)}`);
  }
  return {
    from,
    to,
    piece,
    capturedPiece,
    isCastling,
    isEnPassant,
    isPromotion,
    promotionPieceType,
    castlingRookFrom,
    castlingRookTo
  };
}

export const BOARD_SIZE = 8 as const;
export const MIN_ROW = 0 as const;
export const MAX_ROW = 7 as const;
export const MIN_COL = 0 as const;
export const MAX_COL = 7 as const;
export const WHITE_BACK_RANK = 7 as const;
export const BLACK_BACK_RANK = 0 as const;
export const WHITE_PAWN_START_RANK = 6 as const;
export const BLACK_PAWN_START_RANK = 1 as const;
export const FIFTY_MOVE_RULE_LIMIT = 100 as const;
export const THREEFOLD_REPETITION_LIMIT = 3 as const;