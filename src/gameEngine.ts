import { Color, DrawReason, GameStatus, Piece, PieceType, Position } from "./types";

// ─── Re-export Move and Board interfaces ─────────────────────────────────────

export interface Move {
  from: Position;
  to: Position;
  piece: Piece;
  capturedPiece?: Piece;
  isEnPassant?: boolean;
  isCastling?: boolean;
  castlingRookFrom?: Position;
  castlingRookTo?: Position;
  isPromotion?: boolean;
  promotionPiece?: PieceType;
}

export interface Board {
  pieces: Piece[];
  currentTurn: Color;
  enPassantTarget: Position | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  positionHistory: string[];
}

// ─── GameState ────────────────────────────────────────────────────────────────

export interface GameState {
  board: Board;
  status: GameStatus;
  drawReason?: DrawReason;
  moveHistory: Move[];
  capturedPieces: { white: Piece[]; black: Piece[] };
  winner?: Color;
  pendingPromotion: { from: Position; to: Position; color: Color } | null;
}

// ─── Board Helpers ────────────────────────────────────────────────────────────

export function generateId(): string {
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

function createInitialBoard(): Board {
  const pieces: Piece[] = [];

  // Black pieces (top)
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

  for (let col = 0; col <= 7; col++) {
    pieces.push(makePiece(backRankOrder[col], Color.Black, 0, col));
    pieces.push(makePiece(PieceType.Pawn, Color.Black, 1, col));
  }

  // White pieces (bottom)
  for (let col = 0; col <= 7; col++) {
    pieces.push(makePiece(PieceType.Pawn, Color.White, 6, col));
    pieces.push(makePiece(backRankOrder[col], Color.White, 7, col));
  }

  return {
    pieces,
    currentTurn: Color.White,
    enPassantTarget: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    positionHistory: [],
  };
}

// ─── Position Helpers ─────────────────────────────────────────────────────────

function posEq(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

function inBounds(row: number, col: number): boolean {
  return row >= 0 && row <= 7 && col >= 0 && col <= 7;
}

function getPieceAt(pieces: Piece[], pos: Position): Piece | null {
  const found = pieces.find((p) => posEq(p.position, pos));
  return found !== undefined ? found : null;
}

function clonePiece(p: Piece): Piece {
  return { ...p, position: { ...p.position } };
}

function cloneBoard(board: Board): Board {
  return {
    pieces: board.pieces.map(clonePiece),
    currentTurn: board.currentTurn,
    enPassantTarget: board.enPassantTarget ? { ...board.enPassantTarget } : null,
    halfMoveClock: board.halfMoveClock,
    fullMoveNumber: board.fullMoveNumber,
    positionHistory: [...board.positionHistory],
  };
}

// ─── Position Key for Repetition ─────────────────────────────────────────────

function boardPositionKey(board: Board): string {
  const sortedPieces = [...board.pieces]
    .sort((a, b) => {
      if (a.position.row !== b.position.row) return a.position.row - b.position.row;
      if (a.position.col !== b.position.col) return a.position.col - b.position.col;
      return a.color.localeCompare(b.color);
    })
    .map((p) => `${p.type[0]}${p.color[0]}${p.position.row}${p.position.col}${p.hasMoved ? 1 : 0}`)
    .join(",");
  const ep = board.enPassantTarget
    ? `ep${board.enPassantTarget.row}${board.enPassantTarget.col}`
    : "ep-";
  return `${sortedPieces}|${ep}|${board.currentTurn}`;
}

// ─── Move Generation ──────────────────────────────────────────────────────────

function getRawMoves(piece: Piece, board: Board): Position[] {
  const { type, color, position } = piece;
  const { row, col } = position;
  const moves: Position[] = [];
  const isWhite = color === Color.White;

  const addIfInBounds = (r: number, c: number) => {
    if (inBounds(r, c)) moves.push({ row: r, col: c });
  };

  const addSliding = (directions: [number, number][]) => {
    for (const [dr, dc] of directions) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const occupant = getPieceAt(board.pieces, { row: r, col: c });
        if (occupant !== null) {
          if (occupant.color !== color) moves.push({ row: r, col: c });
          break;
        }
        moves.push({ row: r, col: c });
        r += dr;
        c += dc;
      }
    }
  };

  switch (type) {
    case PieceType.Pawn: {
      const dir = isWhite ? -1 : 1;
      const startRow = isWhite ? 6 : 1;

      // Forward one
      if (inBounds(row + dir, col) && getPieceAt(board.pieces, { row: row + dir, col }) === null) {
        moves.push({ row: row + dir, col });
        // Forward two from start
        if (
          row === startRow &&
          getPieceAt(board.pieces, { row: row + 2 * dir, col }) === null
        ) {
          moves.push({ row: row + 2 * dir, col });
        }
      }

      // Diagonal captures
      for (const dc of [-1, 1]) {
        const targetRow = row + dir;
        const targetCol = col + dc;
        if (!inBounds(targetRow, targetCol)) continue;
        const target = getPieceAt(board.pieces, { row: targetRow, col: targetCol });
        if (target !== null && target.color !== color) {
          moves.push({ row: targetRow, col: targetCol });
        }
        // En passant
        if (
          board.enPassantTarget !== null &&
          board.enPassantTarget.row === targetRow &&
          board.enPassantTarget.col === targetCol
        ) {
          moves.push({ row: targetRow, col: targetCol });
        }
      }
      break;
    }

    case PieceType.Knight: {
      const knightMoves: [number, number][] = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of knightMoves) {
        const r = row + dr;
        const c = col + dc;
        if (!inBounds(r, c)) continue;
        const occupant = getPieceAt(board.pieces, { row: r, col: c });
        if (occupant === null || occupant.color !== color) {
          addIfInBounds(r, c);
        }
      }
      break;
    }

    case PieceType.Bishop:
      addSliding([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      break;

    case PieceType.Rook:
      addSliding([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      break;

    case PieceType.Queen:
      addSliding([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
      break;

    case PieceType.King: {
      for (const dr of [-1, 0, 1]) {
        for (const dc of [-1, 0, 1]) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (!inBounds(r, c)) continue;
          const occupant = getPieceAt(board.pieces, { row: r, col: c });
          if (occupant === null || occupant.color !== color) {
            moves.push({ row: r, col: c });
          }
        }
      }

      // Castling
      if (!piece.hasMoved) {
        const castlingRow = isWhite ? 7 : 0;
        // Kingside
        const kingsideRook = getPieceAt(board.pieces, { row: castlingRow, col: 7 });
        if (
          kingsideRook !== null &&
          kingsideRook.type === PieceType.Rook &&
          kingsideRook.color === color &&
          !kingsideRook.hasMoved &&
          getPieceAt(board.pieces, { row: castlingRow, col: 5 }) === null &&
          getPieceAt(board.pieces, { row: castlingRow, col: 6 }) === null
        ) {
          moves.push({ row: castlingRow, col: 6 });
        }
        // Queenside
        const queensideRook = getPieceAt(board.pieces, { row: castlingRow, col: 0 });
        if (
          queensideRook !== null &&
          queensideRook.type === PieceType.Rook &&
          queensideRook.color === color &&
          !queensideRook.hasMoved &&
          getPieceAt(board.pieces, { row: castlingRow, col: 1 }) === null &&
          getPieceAt(board.pieces, { row: castlingRow, col: 2 }) === null &&
          getPieceAt(board.pieces, { row: castlingRow, col: 3 }) === null
        ) {
          moves.push({ row: castlingRow, col: 2 });
        }
      }
      break;
    }
  }

  return moves;
}

// ─── Check Detection ──────────────────────────────────────────────────────────

function isSquareAttackedBy(board: Board, pos: Position, attackerColor: Color): boolean {
  const attackerPieces = board.pieces.filter((p) => p.color === attackerColor);
  for (const attacker of attackerPieces) {
    const rawMoves = getRawMovesForAttack(attacker, board);
    if (rawMoves.some((m) => posEq(m, pos))) return true;
  }
  return false;
}

// Raw moves without castling (to avoid infinite recursion)
function getRawMovesForAttack(piece: Piece, board: Board): Position[] {
  const { type, color, position } = piece;
  const { row, col } = position;
  const moves: Position[] = [];
  const isWhite = color === Color.White;

  const addSliding = (directions: [number, number][]) => {
    for (const [dr, dc] of directions) {
      let r = row + dr;
      let c = col + dc;
      while (inBounds(r, c)) {
        const occupant = getPieceAt(board.pieces, { row: r, col: c });
        if (occupant !== null) {
          if (occupant.color !== color) moves.push({ row: r, col: c });
          break;
        }
        moves.push({ row: r, col: c });
        r += dr;
        c += dc;
      }
    }
  };

  switch (type) {
    case PieceType.Pawn: {
      const dir = isWhite ? -1 : 1;
      for (const dc of [-1, 1]) {
        const r = row + dir;
        const c = col + dc;
        if (inBounds(r, c)) moves.push({ row: r, col: c });
      }
      break;
    }
    case PieceType.Knight: {
      const knightMoves: [number, number][] = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2], [1, 2], [2, -1], [2, 1],
      ];
      for (const [dr, dc] of knightMoves) {
        const r = row + dr;
        const c = col + dc;
        if (inBounds(r, c)) {
          const occupant = getPieceAt(board.pieces, { row: r, col: c });
          if (occupant === null || occupant.color !== color) {
            moves.push({ row: r, col: c });
          }
        }
      }
      break;
    }
    case PieceType.Bishop:
      addSliding([[-1, -1], [-1, 1], [1, -1], [1, 1]]);
      break;
    case PieceType.Rook:
      addSliding([[-1, 0], [1, 0], [0, -1], [0, 1]]);
      break;
    case PieceType.Queen:
      addSliding([[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]]);
      break;
    case PieceType.King: {
      for (const dr of [-1, 0, 1]) {
        for (const dc of [-1, 0, 1]) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (inBounds(r, c)) {
            const occupant = getPieceAt(board.pieces, { row: r, col: c });
            if (occupant === null || occupant.color !== color) {
              moves.push({ row: r, col: c });
            }
          }
        }
      }
      break;
    }
  }

  return moves;
}

function isInCheck(board: Board, color: Color): boolean {
  const king = board.pieces.find((p) => p.type === PieceType.King && p.color === color);
  if (king === undefined) return false;
  const opponentColor = color === Color.White ? Color.Black : Color.White;
  return isSquareAttackedBy(board, king.position, opponentColor);
}

// ─── Apply Move to Board ──────────────────────────────────────────────────────

function applyMoveToBoard(board: Board, move: Move): Board {
  const newBoard = cloneBoard(board);
  const movingPiece = newBoard.pieces.find((p) => posEq(p.position, move.from));

  if (movingPiece === null || movingPiece === undefined) {
    throw new Error(`No piece at position (${move.from.row}, ${move.from.col})`);
  }

  // Remove captured piece
  if (move.isEnPassant) {
    const capturedPawnRow = movingPiece.color === Color.White ? move.to.row + 1 : move.to.row - 1;
    newBoard.pieces = newBoard.pieces.filter(
      (p) => !(p.position.row === capturedPawnRow && p.position.col === move.to.col)
    );
  } else if (move.capturedPiece !== undefined) {
    newBoard.pieces = newBoard.pieces.filter((p) => !posEq(p.position, move.to));
  }

  // Move the piece
  movingPiece.position = { ...move.to };
  movingPiece.hasMoved = true;

  // Handle promotion
  if (move.isPromotion && move.promotionPiece !== undefined) {
    movingPiece.type = move.promotionPiece;
  }

  // Handle castling: move rook
  if (move.isCastling && move.castlingRookFrom !== undefined && move.castlingRookTo !== undefined) {
    const rook = newBoard.pieces.find((p) => posEq(p.position, move.castlingRookFrom!));
    if (rook !== undefined) {
      rook.position = { ...move.castlingRookTo! };
      rook.hasMoved = true;
    }
  }

  // Update en passant target
  if (
    movingPiece.type === PieceType.Pawn &&
    Math.abs(move.to.row - move.from.row) === 2
  ) {
    newBoard.enPassantTarget = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  } else {
    newBoard.enPassantTarget = null;
  }

  // Update half-move clock
  if (
    movingPiece.type === PieceType.Pawn ||
    move.capturedPiece !== undefined ||
    move.isEnPassant
  ) {
    newBoard.halfMoveClock = 0;
  } else {
    newBoard.halfMoveClock += 1;
  }

  // Update full move number
  if (board.currentTurn === Color.Black) {
    newBoard.fullMoveNumber += 1;
  }

  // Switch turn
  newBoard.currentTurn =
    board.currentTurn === Color.White ? Color.Black : Color.White;

  // Record position
  const posKey = boardPositionKey(newBoard);
  newBoard.positionHistory = [...newBoard.positionHistory, posKey];

  return newBoard;
}

// ─── Legal Move Generation ────────────────────────────────────────────────────

function getLegalMoves(piece: Piece, board: Board): Position[] {
  if (typeof piece !== "object" || piece === null) {
    throw new TypeError("piece must be a non-null object");
  }

  const rawMoves = getRawMoves(piece, board);
  const legalMoves: Position[] = [];

  for (const target of rawMoves) {
    // Build a temporary move
    const capturedPiece = getPieceAt(board.pieces, target) ?? undefined;
    const isEnPassant =
      piece.type === PieceType.Pawn &&
      board.enPassantTarget !== null &&
      posEq(target, board.enPassantTarget) &&
      capturedPiece === undefined;

    let isCastling = false;
    let castlingRookFrom: Position | undefined;
    let castlingRookTo: Position | undefined;

    if (
      piece.type === PieceType.King &&
      Math.abs(target.col - piece.position.col) === 2
    ) {
      isCastling = true;
      const castlingRow = piece.color === Color.White ? 7 : 0;
      if (target.col === 6) {
        castlingRookFrom = { row: castlingRow, col: 7 };
        castlingRookTo = { row: castlingRow, col: 5 };
      } else {
        castlingRookFrom = { row: castlingRow, col: 0 };
        castlingRookTo = { row: castlingRow, col: 3 };
      }

      // Check if king passes through attacked square
      const passCol = target.col === 6 ? 5 : 3;
      const opponentColor = piece.color === Color.White ? Color.Black : Color.White;
      if (isSquareAttackedBy(board, { row: castlingRow, col: passCol }, opponentColor)) {
        continue;
      }
      if (isSquareAttackedBy(board, { row: castlingRow, col: piece.position.col }, opponentColor)) {
        continue;
      }
    }

    const tempMove: Move = {
      from: { ...piece.position },
      to: { ...target },
      piece: clonePiece(piece),
      capturedPiece,
      isEnPassant,
      isCastling,
      castlingRookFrom,
      castlingRookTo,
    };

    try {
      const newBoard = applyMoveToBoard(board, tempMove);
      if (!isInCheck(newBoard, piece.color)) {
        legalMoves.push(target);
      }
    } catch {
      // Skip invalid moves
    }
  }

  return legalMoves;
}

function getAllLegalMoves(board: Board, color: Color): Move[] {
  const moves: Move[] = [];
  const colorPieces = board.pieces.filter((p) => p.color === color);

  for (const piece of colorPieces) {
    const targets = getLegalMoves(piece, board);
    for (const target of targets) {
      const capturedPiece = getPieceAt(board.pieces, target) ?? undefined;
      const isEnPassant =
        piece.type === PieceType.Pawn &&
        board.enPassantTarget !== null &&
        posEq(target, board.enPassantTarget) &&
        capturedPiece === undefined;

      let isCastling = false;
      let castlingRookFrom: Position | undefined;
      let castlingRookTo: Position | undefined;

      if (piece.type === PieceType.King && Math.abs(target.col - piece.position.col) === 2) {
        isCastling = true;
        const castlingRow = piece.color === Color.White ? 7 : 0;
        if (target.col === 6) {
          castlingRookFrom = { row: castlingRow, col: 7 };
          castlingRookTo = { row: castlingRow, col: 5 };
        } else {
          castlingRookFrom = { row: castlingRow, col: 0 };
          castlingRookTo = { row: castlingRow, col: 3 };
        }
      }

      moves.push({
        from: { ...piece.position },
        to: { ...target },
        piece: clonePiece(piece),
        capturedPiece,
        isEnPassant,
        isCastling,
        castlingRookFrom,
        castlingRookTo,
      });
    }
  }

  return moves;
}

// ─── Insufficient Material Detection ─────────────────────────────────────────

function hasInsufficientMaterial(board: Board): boolean {
  const pieces = board.pieces;
  const whitePieces = pieces.filter((p) => p.color === Color.White);
  const blackPieces = pieces.filter((p) => p.color === Color.Black);

  const isMinorPiece = (p: Piece) =>
    p.type === PieceType.Bishop || p.type === PieceType.Knight;

  // King vs King
  if (whitePieces.length === 1 && blackPieces.length === 1) return true;

  // King + minor vs King
  if (whitePieces.length === 2 && blackPieces.length === 1) {
    if (whitePieces.some(isMinorPiece)) return true;
  }
  if (blackPieces.length === 2 && whitePieces.length === 1) {
    if (blackPieces.some(isMinorPiece)) return true;
  }

  // King + Bishop vs King + Bishop (same color bishops)
  if (whitePieces.length === 2 && blackPieces.length === 2) {
    const whiteBishop = whitePieces.find((p) => p.type === PieceType.Bishop);
    const blackBishop = blackPieces.find((p) => p.type === PieceType.Bishop);
    if (whiteBishop !== undefined && blackBishop !== undefined) {
      const whiteBishopColor =
        (whiteBishop.position.row + whiteBishop.position.col) % 2;
      const blackBishopColor =
        (blackBishop.position.row + blackBishop.position.col) % 2;
      if (whiteBishopColor === blackBishopColor) return true;
    }
  }

  return false;
}

// ─── Draw Condition Detection ─────────────────────────────────────────────────

function checkThreefoldRepetition(board: Board): boolean {
  const positionCounts = new Map<string, number>();
  for (const pos of board.positionHistory) {
    const count = (positionCounts.get(pos) ?? 0) + 1;
    positionCounts.set(pos, count);
    if (count >= 3) return true;
  }
  return false;
}

function checkFiftyMoveRule(board: Board): boolean {
  return board.halfMoveClock >= 100;
}

// ─── Game Status Evaluation ───────────────────────────────────────────────────

function evaluateGameStatus(board: Board): {
  status: GameStatus;
  drawReason?: DrawReason;
  winner?: Color;
} {
  const currentColor = board.currentTurn;
  const opponentColor = currentColor === Color.White ? Color.Black : Color.White;

  // Check for insufficient material
  if (hasInsufficientMaterial(board)) {
    return { status: GameStatus.Draw, drawReason: DrawReason.InsufficientMaterial };
  }

  // Check fifty-move rule
  if (checkFiftyMoveRule(board)) {
    return { status: GameStatus.Draw, drawReason: DrawReason.FiftyMoveRule };
  }

  // Check threefold repetition
  if (checkThreefoldRepetition(board)) {
    return { status: GameStatus.Draw, drawReason: DrawReason.ThreefoldRepetition };
  }

  const legalMoves = getAllLegalMoves(board, currentColor);
  const inCheck = isInCheck(board, currentColor);

  if (legalMoves.length === 0) {
    if (inCheck) {
      return { status: GameStatus.Checkmate, winner: opponentColor };
    } else {
      return { status: GameStatus.Stalemate, drawReason: DrawReason.Stalemate };
    }
  }

  if (inCheck) {
    return { status: GameStatus.Check };
  }

  return { status: GameStatus.Active };
}

// ─── GameEngine Class ─────────────────────────────────────────────────────────

export class GameEngine {
  private state: GameState;

  constructor() {
    this.state = this.createInitialState();
  }

  private createInitialState(): GameState {
    const board = createInitialBoard();
    const posKey = boardPositionKey(board);
    board.positionHistory = [posKey];
    return {
      board,
      status: GameStatus.Active,
      moveHistory: [],
      capturedPieces: { white: [], black: [] },
      pendingPromotion: null,
    };
  }

  getState(): GameState {
    return {
      board: cloneBoard(this.state.board),
      status: this.state.status,
      drawReason: this.state.drawReason,
      moveHistory: [...this.state.moveHistory],
      capturedPieces: {
        white: this.state.capturedPieces.white.map(clonePiece),
        black: this.state.capturedPieces.black.map(clonePiece),
      },
      winner: this.state.winner,
      pendingPromotion: this.state.pendingPromotion
        ? { ...this.state.pendingPromotion }
        : null,
    };
  }

  getBoard(): Board {
    return cloneBoard(this.state.board);
  }

  getCurrentTurn(): Color {
    return this.state.board.currentTurn;
  }

  getStatus(): GameStatus {
    return this.state.status;
  }

  getMoveHistory(): Move[] {
    return [...this.state.moveHistory];
  }

  getCapturedPieces(): { white: Piece[]; black: Piece[] } {
    return {
      white: this.state.capturedPieces.white.map(clonePiece),
      black: this.state.capturedPieces.black.map(clonePiece),
    };
  }

  getLegalMovesForPiece(position: Position): Position[] {
    if (typeof position !== "object" || position === null) {
      throw new TypeError("position must be a non-null object");
    }
    if (
      typeof position.row !== "number" ||
      typeof position.col !== "number"
    ) {
      throw new TypeError("position.row and position.col must be numbers");
    }

    // Game must be active or in check to allow move selection
    if (
      this.state.status === GameStatus.Checkmate ||
      this.state.status === GameStatus.Stalemate ||
      this.state.status === GameStatus.Draw
    ) {
      return [];
    }

    // Pending promotion blocks other moves
    if (this.state.pendingPromotion !== null) {
      return [];
    }

    const piece = getPieceAt(this.state.board.pieces, position);
    if (piece === null) return [];
    if (piece.color !== this.state.board.currentTurn) return [];

    try {
      return getLegalMoves(piece, this.state.board);
    } catch (err) {
      throw new Error(
        `Failed to get legal moves for piece at (${position.row}, ${position.col}): ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  makeMove(from: Position, to: Position, promotionPiece?: PieceType): boolean {
    if (typeof from !== "object" || from === null) {
      throw new TypeError("from must be a non-null object");
    }
    if (typeof to !== "object" || to === null) {
      throw new TypeError("to must be a non-null object");
    }

    // Game over — no moves allowed
    if (
      this.state.status === GameStatus.Checkmate ||
      this.state.status === GameStatus.Stalemate ||
      this.state.status === GameStatus.Draw
    ) {
      return false;
    }

    // Pending promotion must be resolved first
    if (this.state.pendingPromotion !== null) {
      return false;
    }

    const piece = getPieceAt(this.state.board.pieces, from);
    if (piece === null) return false;
    if (piece.color !== this.state.board.currentTurn) return false;

    let legalTargets: Position[];
    try {
      legalTargets = getLegalMoves(piece, this.state.board);
    } catch (err) {
      throw new Error(
        `Failed to compute legal moves: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    const isLegal = legalTargets.some((t) => posEq(t, to));
    if (!isLegal) return false;

    // Determine move metadata
    const capturedPiece = getPieceAt(this.state.board.pieces, to) ?? undefined;
    const isEnPassant =
      piece.type === PieceType.Pawn &&
      this.state.board.enPassantTarget !== null &&
      posEq(to, this.state.board.enPassantTarget) &&
      capturedPiece === undefined;

    let isCastling = false;
    let castlingRookFrom: Position | undefined;
    let castlingRookTo: Position | undefined;

    if (piece.type === PieceType.King && Math.abs(to.col - from.col) === 2) {
      isCastling = true;
      const castlingRow = piece.color === Color.White ? 7 : 0;
      if (to.col === 6) {
        castlingRookFrom = { row: castlingRow, col: 7 };
        castlingRookTo = { row: castlingRow, col: 5 };
      } else {
        castlingRookFrom = { row: castlingRow, col: 0 };
        castlingRookTo = { row: castlingRow, col: 3 };
      }
    }

    // Check if pawn is promoting
    const isPromotion =
      piece.type === PieceType.Pawn &&
      ((piece.color === Color.White && to.row === 0) ||
        (piece.color === Color.Black && to.row === 7));

    if (isPromotion && promotionPiece === undefined) {
      // Queue the promotion — wait for caller to supply promotionPiece
      this.state.pendingPromotion = { from, to, color: piece.color };
      return true;
    }

    const resolvedPromotionPiece =
      isPromotion && promotionPiece !== undefined ? promotionPiece : undefined;

    // Find the actual captured piece for en passant
    let actualCapturedPiece: Piece | undefined = capturedPiece;
    if (isEnPassant) {
      const capturedPawnRow =
        piece.color === Color.White ? to.row + 1 : to.row - 1;
      const epCapture = getPieceAt(this.state.board.pieces, {
        row: capturedPawnRow,
        col: to.col,
      });
      if (epCapture !== null) {
        actualCapturedPiece = clonePiece(epCapture);
      }
    }

    const move: Move = {
      from: { ...from },
      to: { ...to },
      piece: clonePiece(piece),
      capturedPiece: actualCapturedPiece,
      isEnPassant,
      isCastling,
      castlingRookFrom,
      castlingRookTo,
      isPromotion,
      promotionPiece: resolvedPromotionPiece,
    };

    let newBoard: Board;
    try {
      newBoard = applyMoveToBoard(this.state.board, move);
    } catch (err) {
      throw new Error(
        `Failed to apply move: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    // Update captured pieces
    const newCapturedPieces = {
      white: [...this.state.capturedPieces.white],
      black: [...this.state.capturedPieces.black],
    };

    if (actualCapturedPiece !== undefined) {
      if (actualCapturedPiece.color === Color.White) {
        newCapturedPieces.white = [...newCapturedPieces.white, clonePiece(actualCapturedPiece)];
      } else {
        newCapturedPieces.black = [...newCapturedPieces.black, clonePiece(actualCapturedPiece)];
      }
    }

    // Evaluate new game status
    let gameStatusResult: { status: GameStatus; drawReason?: DrawReason; winner?: Color };
    try {
      gameStatusResult = evaluateGameStatus(newBoard);
    } catch (err) {
      throw new Error(
        `Failed to evaluate game status: ${err instanceof Error ? err.message : String(err)}`
      );
    }

    this.state = {
      board: newBoard,
      status: gameStatusResult.status,
      drawReason: gameStatusResult.drawReason,
      winner: gameStatusResult.winner,
      moveHistory: [...this.state.moveHistory, move],
      capturedPieces: newCapturedPieces,
      pendingPromotion: null,
    };

    return true;
  }

  resolvePromotion(promotionPiece: PieceType): boolean {
    if (typeof promotionPiece !== "string") {
      throw new TypeError("promotionPiece must be a string (PieceType)");
    }

    const pending = this.state.pendingPromotion;
    if (pending === null) {
      return false;
    }

    const validPromotionPieces = [
      PieceType.Queen,
      PieceType.Rook,
      PieceType.Bishop,
      PieceType.Knight,
    ];
    if (!validPromotionPieces.includes(promotionPiece)) {
      throw new Error(
        `Invalid promotion piece: ${promotionPiece}. Must be queen, rook, bishop, or knight.`
      );
    }

    // Clear pending and replay the move with the promotion piece
    this.state = { ...this.state, pendingPromotion: null };
    return this.makeMove(pending.from, pending.to, promotionPiece);
  }

  restart(): void {
    this.state = this.createInitialState();
  }

  isGameOver(): boolean {
    return (
      this.state.status === GameStatus.Checkmate ||
      this.state.status === GameStatus.Stalemate ||
      this.state.status === GameStatus.Draw
    );
  }

  getWinner(): Color | undefined {
    return this.state.winner;
  }

  getDrawReason(): DrawReason | undefined {
    return this.state.drawReason;
  }

  getPendingPromotion(): { from: Position; to: Position; color: Color } | null {
    return this.state.pendingPromotion ? { ...this.state.pendingPromotion } : null;
  }

  // Utility: check if a specific position is under attack by a given color
  isSquareAttacked(position: Position, byColor: Color): boolean {
    if (typeof position !== "object" || position === null) {
      throw new TypeError("position must be a non-null object");
    }
    return isSquareAttackedBy(this.state.board, position, byColor);
  }

  // Utility: check if the current player is in check
  isCurrentPlayerInCheck(): boolean {
    return isInCheck(this.state.board, this.state.board.currentTurn);
  }
}

// ─── Default Export ───────────────────────────────────────────────────────────

export default GameEngine;