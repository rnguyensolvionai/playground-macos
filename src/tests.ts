import { PieceType, Color, GameStatus } from "./types";
import type { Position, Piece, Move } from "./types";

// ─── Board coordinate helpers ────────────────────────────────────────────────

function posKey(pos: Position): string {
  return `${pos.row},${pos.col}`;
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row <= 7 && col >= 0 && col <= 7;
}

// ─── Chess Engine ─────────────────────────────────────────────────────────────

export interface GameState {
  pieces: Piece[];
  board: (Piece | null)[][];
  currentTurn: Color;
  currentPlayer: string;
  status: GameStatus;
  gameOver: boolean;
  inCheck: boolean;
  moveHistory: Move[];
  capturedPieces: Piece[];
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  castlingRights: {
    white: { kingSide: boolean; queenSide: boolean };
    black: { kingSide: boolean; queenSide: boolean };
  };
  promotionPending: { pawn: Piece; to: Position } | null;
}

// ─── Board builder from pieces ───────────────────────────────────────────────

function buildBoard(pieces: Piece[]): (Piece | null)[][] {
  const board: (Piece | null)[][] = [];
  for (let r = 0; r < 8; r++) {
    const row: (Piece | null)[] = [];
    for (let c = 0; c < 8; c++) {
      row.push(null);
    }
    board.push(row);
  }
  for (const p of pieces) {
    board[p.position.row][p.position.col] = p;
  }
  return board;
}

// ─── Initial Board Setup ─────────────────────────────────────────────────────

function createPiece(
  type: PieceType,
  color: Color,
  row: number,
  col: number
): Piece {
  return {
    id: `${color}-${type}-${row}-${col}-${Math.random().toString(36).slice(2)}`,
    type,
    color,
    position: { row, col },
    hasMoved: false,
  };
}

export function createInitialGameState(): GameState {
  const pieces: Piece[] = [];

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

  // Black back rank (row 0) and pawns (row 1)
  for (let col = 0; col < 8; col++) {
    pieces.push(createPiece(backRankOrder[col], Color.Black, 0, col));
    pieces.push(createPiece(PieceType.Pawn, Color.Black, 1, col));
  }

  // White pawns (row 6) and back rank (row 7)
  for (let col = 0; col < 8; col++) {
    pieces.push(createPiece(PieceType.Pawn, Color.White, 6, col));
    pieces.push(createPiece(backRankOrder[col], Color.White, 7, col));
  }

  return {
    pieces,
    board: buildBoard(pieces),
    currentTurn: Color.White,
    currentPlayer: "white",
    status: GameStatus.Active,
    gameOver: false,
    inCheck: false,
    moveHistory: [],
    capturedPieces: [],
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    castlingRights: {
      white: { kingSide: true, queenSide: true },
      black: { kingSide: true, queenSide: true },
    },
    promotionPending: null,
  };
}

// ─── Board lookup helpers ─────────────────────────────────────────────────────

export function getPieceAt(
  pieces: Piece[],
  row: number,
  col: number
): Piece | null {
  if (!inBounds(row, col)) return null;
  const found = pieces.find(
    (p) => p.position.row === row && p.position.col === col
  );
  return found ?? null;
}

function isOccupiedByColor(
  pieces: Piece[],
  row: number,
  col: number,
  color: Color
): boolean {
  const piece = getPieceAt(pieces, row, col);
  if (piece === null) return false;
  return piece.color === color;
}

// ─── Raw move generation (ignoring check) ────────────────────────────────────

export function getRawMoves(
  piece: Piece,
  pieces: Piece[],
  enPassantTarget: Position | null,
  castlingRights: GameState["castlingRights"]
): Position[] {
  if (!piece) return [];

  const { row, col, color, type } = piece;
  const moves: Position[] = [];
  const enemy = color === Color.White ? Color.Black : Color.White;

  const addIfValid = (r: number, c: number): boolean => {
    if (!inBounds(r, c)) return false;
    const occupant = getPieceAt(pieces, r, c);
    if (occupant !== null && occupant.color === color) return false;
    moves.push({ row: r, col: c });
    return occupant === null;
  };

  const slide = (dr: number, dc: number) => {
    let r = row + dr;
    let c = col + dc;
    while (inBounds(r, c)) {
      const occupant = getPieceAt(pieces, r, c);
      if (occupant !== null) {
        if (occupant.color === enemy) moves.push({ row: r, col: c });
        break;
      }
      moves.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
  };

  switch (type) {
    case PieceType.Pawn: {
      const dir = color === Color.White ? -1 : 1;
      const startRow = color === Color.White ? 6 : 1;

      // Forward one square
      if (inBounds(row + dir, col) && getPieceAt(pieces, row + dir, col) === null) {
        moves.push({ row: row + dir, col });
        // Forward two squares from starting position
        if (row === startRow && getPieceAt(pieces, row + 2 * dir, col) === null) {
          moves.push({ row: row + 2 * dir, col });
        }
      }

      // Diagonal captures
      for (const dc of [-1, 1]) {
        const tr = row + dir;
        const tc = col + dc;
        if (inBounds(tr, tc)) {
          const target = getPieceAt(pieces, tr, tc);
          if (target !== null && target.color === enemy) {
            moves.push({ row: tr, col: tc });
          }
          // En passant
          if (
            enPassantTarget !== null &&
            enPassantTarget.row === tr &&
            enPassantTarget.col === tc
          ) {
            moves.push({ row: tr, col: tc });
          }
        }
      }
      break;
    }

    case PieceType.Knight: {
      const knightMoves = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of knightMoves) {
        addIfValid(row + dr, col + dc);
      }
      break;
    }

    case PieceType.Bishop: {
      slide(-1, -1);
      slide(-1, 1);
      slide(1, -1);
      slide(1, 1);
      break;
    }

    case PieceType.Rook: {
      slide(-1, 0);
      slide(1, 0);
      slide(0, -1);
      slide(0, 1);
      break;
    }

    case PieceType.Queen: {
      slide(-1, -1);
      slide(-1, 1);
      slide(1, -1);
      slide(1, 1);
      slide(-1, 0);
      slide(1, 0);
      slide(0, -1);
      slide(0, 1);
      break;
    }

    case PieceType.King: {
      const kingMoves = [
        [-1, -1], [-1, 0], [-1, 1],
        [0, -1],           [0, 1],
        [1, -1],  [1, 0],  [1, 1],
      ];
      for (const [dr, dc] of kingMoves) {
        addIfValid(row + dr, col + dc);
      }

      // Castling
      const rights =
        color === Color.White
          ? castlingRights.white
          : castlingRights.black;
      const backRow = color === Color.White ? 7 : 0;

      if (!piece.hasMoved && row === backRow && col === 4) {
        // King-side castling
        if (rights.kingSide) {
          const rook = getPieceAt(pieces, backRow, 7);
          if (
            rook !== null &&
            rook.type === PieceType.Rook &&
            !rook.hasMoved &&
            getPieceAt(pieces, backRow, 5) === null &&
            getPieceAt(pieces, backRow, 6) === null
          ) {
            moves.push({ row: backRow, col: 6 });
          }
        }
        // Queen-side castling
        if (rights.queenSide) {
          const rook = getPieceAt(pieces, backRow, 0);
          if (
            rook !== null &&
            rook.type === PieceType.Rook &&
            !rook.hasMoved &&
            getPieceAt(pieces, backRow, 1) === null &&
            getPieceAt(pieces, backRow, 2) === null &&
            getPieceAt(pieces, backRow, 3) === null
          ) {
            moves.push({ row: backRow, col: 2 });
          }
        }
      }
      break;
    }
  }

  return moves;
}

// ─── Check detection ──────────────────────────────────────────────────────────

export function isSquareAttackedBy(
  pieces: Piece[],
  row: number,
  col: number,
  attackerColor: Color
): boolean {
  const attackers = pieces.filter((p) => p.color === attackerColor);

  for (const attacker of attackers) {
    const rawMoves = getRawMoves(
      attacker,
      pieces,
      null,
      {
        white: { kingSide: false, queenSide: false },
        black: { kingSide: false, queenSide: false },
      }
    );
    for (const m of rawMoves) {
      if (m.row === row && m.col === col) return true;
    }
  }
  return false;
}

export function isInCheck(pieces: Piece[], color: Color): boolean {
  const king = pieces.find(
    (p) => p.type === PieceType.King && p.color === color
  );
  if (king === null || king === undefined) return false;
  const enemy = color === Color.White ? Color.Black : Color.White;
  return isSquareAttackedBy(pieces, king.position.row, king.position.col, enemy);
}

// ─── Simulate a move and return new pieces array ──────────────────────────────

function simulateMove(
  pieces: Piece[],
  from: Position,
  to: Position,
  enPassantTarget: Position | null
): Piece[] {
  const movingPiece = getPieceAt(pieces, from.row, from.col);
  if (movingPiece === null) return pieces;

  let newPieces = pieces.filter(
    (p) => !(p.position.row === from.row && p.position.col === from.col)
  );

  // Remove captured piece (including en passant)
  const isEnPassant =
    movingPiece.type === PieceType.Pawn &&
    enPassantTarget !== null &&
    to.row === enPassantTarget.row &&
    to.col === enPassantTarget.col;

  if (isEnPassant) {
    const captureRow = from.row; // the pawn being captured is on the same row as moving pawn
    newPieces = newPieces.filter(
      (p) => !(p.position.row === captureRow && p.position.col === to.col)
    );
  } else {
    newPieces = newPieces.filter(
      (p) => !(p.position.row === to.row && p.position.col === to.col)
    );
  }

  const updatedPiece: Piece = {
    ...movingPiece,
    position: { row: to.row, col: to.col },
    hasMoved: true,
  };
  newPieces.push(updatedPiece);

  // Handle castling: also move the rook
  if (
    movingPiece.type === PieceType.King &&
    Math.abs(to.col - from.col) === 2
  ) {
    const backRow = from.row;
    if (to.col === 6) {
      // King-side
      const rook = getPieceAt(newPieces, backRow, 7);
      if (rook !== null) {
        newPieces = newPieces.filter(
          (p) => !(p.position.row === backRow && p.position.col === 7)
        );
        newPieces.push({
          ...rook,
          position: { row: backRow, col: 5 },
          hasMoved: true,
        });
      }
    } else if (to.col === 2) {
      // Queen-side
      const rook = getPieceAt(newPieces, backRow, 0);
      if (rook !== null) {
        newPieces = newPieces.filter(
          (p) => !(p.position.row === backRow && p.position.col === 0)
        );
        newPieces.push({
          ...rook,
          position: { row: backRow, col: 3 },
          hasMoved: true,
        });
      }
    }
  }

  return newPieces;
}

// ─── Legal move generation (filters moves that leave king in check) ────────────

export function getLegalMoves(
  piece: Piece,
  gameState: GameState
): Position[] {
  if (!piece) return [];

  const rawMoves = getRawMoves(
    piece,
    gameState.pieces,
    gameState.enPassantTarget,
    gameState.castlingRights
  );

  const legalMoves: Position[] = [];

  for (const move of rawMoves) {
    // For castling, verify king doesn't pass through check
    if (
      piece.type === PieceType.King &&
      Math.abs(move.col - piece.position.col) === 2
    ) {
      const backRow = piece.position.row;
      const color = piece.color;
      const enemy = color === Color.White ? Color.Black : Color.White;

      // King must not currently be in check
      if (isInCheck(gameState.pieces, color)) continue;

      // King must not pass through attacked square
      const passCol = move.col === 6 ? 5 : 3;
      if (isSquareAttackedBy(gameState.pieces, backRow, passCol, enemy)) continue;

      // King must not end in check
      const afterPieces = simulateMove(
        gameState.pieces,
        piece.position,
        move,
        gameState.enPassantTarget
      );
      if (isInCheck(afterPieces, color)) continue;

      legalMoves.push(move);
      continue;
    }

    const afterPieces = simulateMove(
      gameState.pieces,
      piece.position,
      move,
      gameState.enPassantTarget
    );
    if (!isInCheck(afterPieces, piece.color)) {
      legalMoves.push(move);
    }
  }

  return legalMoves;
}

export function getAllLegalMoves(
  gameState: GameState,
  color: Color
): Array<{ piece: Piece; moves: Position[] }> {
  const colorPieces = gameState.pieces.filter((p) => p.color === color);
  const result: Array<{ piece: Piece; moves: Position[] }> = [];

  for (const piece of colorPieces) {
    const moves = getLegalMoves(piece, gameState);
    if (moves.length > 0) {
      result.push({ piece, moves });
    }
  }

  return result;
}

// ─── Move application ─────────────────────────────────────────────────────────

export function applyMove(
  gameState: GameState,
  from: Position,
  to: Position,
  promotionType?: PieceType
): GameState | null {
  if (!from || !to) return null;

  const movingPiece = getPieceAt(gameState.pieces, from.row, from.col);
  if (movingPiece === null) return null;

  // Validate it's the right player's turn
  if (movingPiece.color !== gameState.currentTurn) return null;

  // Validate the move is legal
  const legalMoves = getLegalMoves(movingPiece, gameState);
  const isLegal = legalMoves.some((m) => m.row === to.row && m.col === to.col);
  if (!isLegal) return null;

  // Determine if this is en passant
  const isEnPassant =
    movingPiece.type === PieceType.Pawn &&
    gameState.enPassantTarget !== null &&
    to.row === gameState.enPassantTarget.row &&
    to.col === gameState.enPassantTarget.col;

  // Determine if this is castling
  const isCastling =
    movingPiece.type === PieceType.King &&
    Math.abs(to.col - from.col) === 2;

  // Find captured piece
  let capturedPiece: Piece | undefined;
  if (isEnPassant) {
    const captureRow = from.row;
    const found = getPieceAt(gameState.pieces, captureRow, to.col);
    if (found !== null) capturedPiece = found;
  } else {
    const found = getPieceAt(gameState.pieces, to.row, to.col);
    if (found !== null) capturedPiece = found;
  }

  // Check if promotion is pending
  const isPromotion =
    movingPiece.type === PieceType.Pawn &&
    ((movingPiece.color === Color.White && to.row === 0) ||
      (movingPiece.color === Color.Black && to.row === 7));

  // Apply the move
  let newPieces = simulateMove(
    gameState.pieces,
    from,
    to,
    gameState.enPassantTarget
  );

  // Handle promotion
  if (isPromotion) {
    const promType = promotionType ?? PieceType.Queen;
    newPieces = newPieces.map((p) => {
      if (p.position.row === to.row && p.position.col === to.col) {
        return { ...p, type: promType };
      }
      return p;
    });
  }

  // Update castling rights
  const newCastlingRights = {
    white: { ...gameState.castlingRights.white },
    black: { ...gameState.castlingRights.black },
  };

  if (movingPiece.type === PieceType.King) {
    if (movingPiece.color === Color.White) {
      newCastlingRights.white.kingSide = false;
      newCastlingRights.white.queenSide = false;
    } else {
      newCastlingRights.black.kingSide = false;
      newCastlingRights.black.queenSide = false;
    }
  }

  if (movingPiece.type === PieceType.Rook) {
    if (movingPiece.color === Color.White) {
      if (from.col === 7) newCastlingRights.white.kingSide = false;
      if (from.col === 0) newCastlingRights.white.queenSide = false;
    } else {
      if (from.col === 7) newCastlingRights.black.kingSide = false;
      if (from.col === 0) newCastlingRights.black.queenSide = false;
    }
  }

  // If a rook is captured, revoke castling rights for that side
  if (capturedPiece !== undefined && capturedPiece.type === PieceType.Rook) {
    if (capturedPiece.color === Color.White) {
      if (capturedPiece.position.col === 7) newCastlingRights.white.kingSide = false;
      if (capturedPiece.position.col === 0) newCastlingRights.white.queenSide = false;
    } else {
      if (capturedPiece.position.col === 7) newCastlingRights.black.kingSide = false;
      if (capturedPiece.position.col === 0) newCastlingRights.black.queenSide = false;
    }
  }

  // Update en passant target
  let newEnPassantTarget: Position | null = null;
  if (
    movingPiece.type === PieceType.Pawn &&
    Math.abs(to.row - from.row) === 2
  ) {
    newEnPassantTarget = {
      row: (from.row + to.row) / 2,
      col: from.col,
    };
  }

  // Update move clocks
  const newHalfMoveClock =
    movingPiece.type === PieceType.Pawn || capturedPiece !== undefined
      ? 0
      : gameState.halfMoveClock + 1;

  const nextTurn =
    gameState.currentTurn === Color.White ? Color.Black : Color.White;

  const newFullMoveNumber =
    gameState.currentTurn === Color.Black
      ? gameState.fullMoveNumber + 1
      : gameState.fullMoveNumber;

  // Record move
  const moveRecord: Move = {
    from,
    to,
    piece: movingPiece,
    capturedPiece,
    isCastling,
    isEnPassant,
    isPromotion,
    promotionPieceType: isPromotion ? (promotionType ?? PieceType.Queen) : undefined,
  } as Move;

  const newCapturedPieces = capturedPiece !== undefined
    ? [...gameState.capturedPieces, capturedPiece]
    : [...gameState.capturedPieces];

  // Determine new game status
  let newStatus = GameStatus.Active;

  const opponentInCheck = isInCheck(newPieces, nextTurn);
  const opponentHasLegalMoves = getAllLegalMoves(
    {
      pieces: newPieces,
      board: buildBoard(newPieces),
      currentTurn: nextTurn,
      currentPlayer: nextTurn === Color.White ? "white" : "black",
      status: GameStatus.Active,
      gameOver: false,
      inCheck: false,
      moveHistory: [],
      capturedPieces: [],
      enPassantTarget: newEnPassantTarget,
      halfMoveClock: newHalfMoveClock,
      fullMoveNumber: newFullMoveNumber,
      castlingRights: newCastlingRights,
      promotionPending: null,
    },
    nextTurn
  ).length > 0;

  let newGameOver = false;
  if (opponentInCheck) {
    if (!opponentHasLegalMoves) {
      newStatus = GameStatus.Checkmate;
      newGameOver = true;
    } else {
      newStatus = GameStatus.Check;
    }
  } else if (!opponentHasLegalMoves) {
    newStatus = GameStatus.Stalemate;
    newGameOver = true;
  } else if (newHalfMoveClock >= 100) {
    // 50-move rule (100 half-moves)
    newStatus = GameStatus.Draw;
    newGameOver = true;
  }

  return {
    pieces: newPieces,
    board: buildBoard(newPieces),
    currentTurn: nextTurn,
    currentPlayer: nextTurn === Color.White ? "white" : "black",
    status: newStatus,
    gameOver: newGameOver,
    inCheck: opponentInCheck,
    moveHistory: [...gameState.moveHistory, moveRecord],
    capturedPieces: newCapturedPieces,
    enPassantTarget: newEnPassantTarget,
    halfMoveClock: newHalfMoveClock,
    fullMoveNumber: newFullMoveNumber,
    castlingRights: newCastlingRights,
    promotionPending: null,
  };
}

// ─── Move notation helper ─────────────────────────────────────────────────────

export function toAlgebraic(pos: Position): string {
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  if (!inBounds(pos.row, pos.col)) return "??";
  return `${files[pos.col]}${ranks[pos.row]}`;
}

export function fromAlgebraic(sq: string): Position {
  if (typeof sq !== "string" || sq.length < 2) {
    throw new TypeError(`Invalid algebraic notation: ${sq}`);
  }
  const files = "abcdefgh";
  const col = files.indexOf(sq[0]);
  const rank = parseInt(sq[1], 10);
  if (col < 0 || isNaN(rank) || rank < 1 || rank > 8) {
    throw new Error(`Invalid algebraic notation: ${sq}`);
  }
  return { row: 8 - rank, col };
}

// ─── Move history formatting ──────────────────────────────────────────────────

export function formatMove(move: Move): string {
  if (!move || !move.piece) return "";

  const pieceSymbols: Record<PieceType, string> = {
    [PieceType.King]: "K",
    [PieceType.Queen]: "Q",
    [PieceType.Rook]: "R",
    [PieceType.Bishop]: "B",
    [PieceType.Knight]: "N",
    [PieceType.Pawn]: "",
  };

  if (move.isCastling) {
    return move.to.col === 6 ? "O-O" : "O-O-O";
  }

  const piece = move.piece;
  const symbol = pieceSymbols[piece.type];
  const capture = move.capturedPiece !== undefined || move.isEnPassant ? "x" : "";
  const dest = toAlgebraic(move.to);
  const promo =
    move.isPromotion && move.promotionPieceType !== undefined
      ? `=${pieceSymbols[move.promotionPieceType] || "Q"}`
      : "";

  return `${symbol}${capture}${dest}${promo}`;
}

// ─── Restart ──────────────────────────────────────────────────────────────────

export function restartGame(): GameState {
  return createInitialGameState();
}

// ─── Exports for test compatibility ──────────────────────────────────────────

export { PieceType, Color, GameStatus };
export type { Position, Piece, Move };