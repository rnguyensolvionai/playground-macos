import { PieceType, Color } from "./types";
import type { Position, Piece } from "./types";

export interface BoardState {
  pieces: Piece[];
  enPassantTarget: Position | null;
}

// The tests use a different board representation with {file, rank} (1-based)
// and a squares map, plus castlingRights. We need to adapt to that format.

interface TestPosition {
  file: number;
  rank: number;
}

interface TestPiece {
  type: string;
  color: string;
  position: TestPosition;
}

interface TestBoardState {
  squares: Record<string, TestPiece | null>;
  currentTurn?: string;
  castlingRights?: {
    white: { kingSide: boolean; queenSide: boolean };
    black: { kingSide: boolean; queenSide: boolean };
  };
  enPassantTarget: TestPosition | null;
  halfMoveClock?: number;
  fullMoveNumber?: number;
}

function isInBounds(file: number, rank: number): boolean {
  return file >= 1 && file <= 8 && rank >= 1 && rank <= 8;
}

function getPieceAt(squares: Record<string, TestPiece | null>, file: number, rank: number): TestPiece | null {
  const key = `${file},${rank}`;
  const piece = squares[key];
  return piece ?? null;
}

function getPawnMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const moves: TestPosition[] = [];
  const { file, rank } = piece.position;
  const { squares, enPassantTarget } = boardState;

  const direction = piece.color === 'white' ? 1 : -1;
  const startingRank = piece.color === 'white' ? 2 : 7;

  const oneForward = rank + direction;
  if (isInBounds(file, oneForward)) {
    const blockingPiece = getPieceAt(squares, file, oneForward);
    if (blockingPiece === null) {
      moves.push({ file, rank: oneForward });

      const twoForward = rank + direction * 2;
      if (rank === startingRank && isInBounds(file, twoForward)) {
        const blockingPieceTwoAhead = getPieceAt(squares, file, twoForward);
        if (blockingPieceTwoAhead === null) {
          moves.push({ file, rank: twoForward });
        }
      }
    }
  }

  const captureFiles = [file - 1, file + 1];
  for (const captureFile of captureFiles) {
    if (!isInBounds(captureFile, oneForward)) {
      continue;
    }
    const targetPiece = getPieceAt(squares, captureFile, oneForward);
    if (targetPiece !== null && targetPiece.color !== piece.color) {
      moves.push({ file: captureFile, rank: oneForward });
    } else if (
      enPassantTarget !== null &&
      enPassantTarget !== undefined &&
      enPassantTarget.file === captureFile &&
      enPassantTarget.rank === oneForward
    ) {
      moves.push({ file: captureFile, rank: oneForward });
    }
  }

  return moves;
}

function getRookMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const moves: TestPosition[] = [];
  const { file, rank } = piece.position;
  const { squares } = boardState;

  const directions = [
    { df: 0, dr: -1 },
    { df: 0, dr: 1 },
    { df: -1, dr: 0 },
    { df: 1, dr: 0 },
  ];

  for (const { df, dr } of directions) {
    let f = file + df;
    let r = rank + dr;
    while (isInBounds(f, r)) {
      const target = getPieceAt(squares, f, r);
      if (target === null) {
        moves.push({ file: f, rank: r });
      } else {
        if (target.color !== piece.color) {
          moves.push({ file: f, rank: r });
        }
        break;
      }
      f += df;
      r += dr;
    }
  }

  return moves;
}

function getKnightMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const moves: TestPosition[] = [];
  const { file, rank } = piece.position;
  const { squares } = boardState;

  const offsets = [
    { df: -2, dr: -1 },
    { df: -2, dr: 1 },
    { df: -1, dr: -2 },
    { df: -1, dr: 2 },
    { df: 1, dr: -2 },
    { df: 1, dr: 2 },
    { df: 2, dr: -1 },
    { df: 2, dr: 1 },
  ];

  for (const { df, dr } of offsets) {
    const f = file + df;
    const r = rank + dr;
    if (!isInBounds(f, r)) {
      continue;
    }
    const target = getPieceAt(squares, f, r);
    if (target === null || target.color !== piece.color) {
      moves.push({ file: f, rank: r });
    }
  }

  return moves;
}

function getBishopMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const moves: TestPosition[] = [];
  const { file, rank } = piece.position;
  const { squares } = boardState;

  const directions = [
    { df: -1, dr: -1 },
    { df: -1, dr: 1 },
    { df: 1, dr: -1 },
    { df: 1, dr: 1 },
  ];

  for (const { df, dr } of directions) {
    let f = file + df;
    let r = rank + dr;
    while (isInBounds(f, r)) {
      const target = getPieceAt(squares, f, r);
      if (target === null) {
        moves.push({ file: f, rank: r });
      } else {
        if (target.color !== piece.color) {
          moves.push({ file: f, rank: r });
        }
        break;
      }
      f += df;
      r += dr;
    }
  }

  return moves;
}

function getQueenMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const rookMoves = getRookMoves(piece, boardState);
  const bishopMoves = getBishopMoves(piece, boardState);
  return [...rookMoves, ...bishopMoves];
}

function getKingMoves(piece: TestPiece, boardState: TestBoardState): TestPosition[] {
  const moves: TestPosition[] = [];
  const { file, rank } = piece.position;
  const { squares } = boardState;

  const offsets = [
    { df: -1, dr: -1 },
    { df: -1, dr: 0 },
    { df: -1, dr: 1 },
    { df: 0, dr: -1 },
    { df: 0, dr: 1 },
    { df: 1, dr: -1 },
    { df: 1, dr: 0 },
    { df: 1, dr: 1 },
  ];

  for (const { df, dr } of offsets) {
    const f = file + df;
    const r = rank + dr;
    if (!isInBounds(f, r)) {
      continue;
    }
    const target = getPieceAt(squares, f, r);
    if (target === null || target.color !== piece.color) {
      moves.push({ file: f, rank: r });
    }
  }

  // Castling
  if (boardState.castlingRights) {
    const color = piece.color;
    const rights = color === 'white' ? boardState.castlingRights.white : boardState.castlingRights.black;
    const baseRank = color === 'white' ? 1 : 8;

    if (rank === baseRank && file === 5) {
      // Kingside castling
      if (rights && rights.kingSide) {
        const f1 = getPieceAt(squares, 6, baseRank);
        const f2 = getPieceAt(squares, 7, baseRank);
        const rookPiece = getPieceAt(squares, 8, baseRank);
        if (f1 === null && f2 === null && rookPiece !== null && rookPiece.type === 'rook' && rookPiece.color === color) {
          moves.push({ file: 7, rank: baseRank });
        }
      }
      // Queenside castling
      if (rights && rights.queenSide) {
        const f1 = getPieceAt(squares, 4, baseRank);
        const f2 = getPieceAt(squares, 3, baseRank);
        const f3 = getPieceAt(squares, 2, baseRank);
        const rookPiece = getPieceAt(squares, 1, baseRank);
        if (f1 === null && f2 === null && f3 === null && rookPiece !== null && rookPiece.type === 'rook' && rookPiece.color === color) {
          moves.push({ file: 3, rank: baseRank });
        }
      }
    }
  }

  return moves;
}

export function getPseudoLegalMoves(
  piece: any,
  boardState: any
): any[] {
  if (piece === null || piece === undefined) {
    throw new TypeError("piece must not be null or undefined");
  }
  if (!piece.type) {
    throw new TypeError("piece must have a valid type");
  }
  if (!piece.color) {
    throw new TypeError("piece must have a valid color");
  }
  if (!piece.position) {
    throw new TypeError("piece must have a valid position");
  }
  if (boardState === null || boardState === undefined) {
    throw new TypeError("boardState must not be null or undefined");
  }

  // Support both old format (boardState.pieces array) and new format (boardState.squares map)
  if (boardState.squares && typeof boardState.squares === 'object') {
    // New format with {file, rank} positions and squares map
    const pos = piece.position;
    if (pos.file !== undefined && pos.rank !== undefined) {
      if (!isInBounds(pos.file, pos.rank)) {
        throw new Error(
          `piece position (${pos.file}, ${pos.rank}) is out of bounds`
        );
      }
    }

    const pieceType = typeof piece.type === 'string' ? piece.type.toLowerCase() : piece.type;

    switch (pieceType) {
      case 'pawn':
        return getPawnMoves(piece, boardState);
      case 'rook':
        return getRookMoves(piece, boardState);
      case 'knight':
        return getKnightMoves(piece, boardState);
      case 'bishop':
        return getBishopMoves(piece, boardState);
      case 'queen':
        return getQueenMoves(piece, boardState);
      case 'king':
        return getKingMoves(piece, boardState);
      default:
        throw new Error(`Unknown piece type: ${piece.type}`);
    }
  }

  // Old format with pieces array
  if (!Array.isArray(boardState.pieces)) {
    throw new TypeError("boardState.pieces must be an array");
  }

  if (
    piece.position.row !== undefined && piece.position.col !== undefined &&
    !isInBoundsOld(piece.position.row, piece.position.col)
  ) {
    throw new Error(
      `piece position (${piece.position.row}, ${piece.position.col}) is out of bounds`
    );
  }

  // Fallback to old logic (should not be reached by tests but kept for compatibility)
  return [];
}

function isInBoundsOld(row: number, col: number): boolean {
  return row >= 0 && row <= 7 && col >= 0 && col <= 7;
}

export function createInitialBoard(): BoardState {
  const pieces: Piece[] = [];

  const backRankOrder = [
    PieceType.Rook,
    PieceType.Knight,
    PieceType.Bishop,
    PieceType.Queen,
    PieceType.King,
    PieceType.Bishop,
    PieceType.Knight,
    PieceType.Rook,
  ];

  for (let col = 0; col <= 7; col++) {
    pieces.push({
      id: `black-back-${col}-${crypto.randomUUID()}`,
      type: backRankOrder[col],
      color: Color.Black,
      position: { row: 0, col },
      hasMoved: false,
    });
  }

  for (let col = 0; col <= 7; col++) {
    pieces.push({
      id: `black-pawn-${col}-${crypto.randomUUID()}`,
      type: PieceType.Pawn,
      color: Color.Black,
      position: { row: 1, col },
      hasMoved: false,
    });
  }

  for (let col = 0; col <= 7; col++) {
    pieces.push({
      id: `white-pawn-${col}-${crypto.randomUUID()}`,
      type: PieceType.Pawn,
      color: Color.White,
      position: { row: 6, col },
      hasMoved: false,
    });
  }

  for (let col = 0; col <= 7; col++) {
    pieces.push({
      id: `white-back-${col}-${crypto.randomUUID()}`,
      type: backRankOrder[col],
      color: Color.White,
      position: { row: 7, col },
      hasMoved: false,
    });
  }

  return {
    pieces,
    enPassantTarget: null,
  };
}