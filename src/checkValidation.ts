import { Color, Piece, PieceType, Position } from "./types";

// ─── Types ───────────────────────────────────────────────────────────────────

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

// ─── Board Helpers ────────────────────────────────────────────────────────────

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

type CellValue = { type: string; color: string; id: string; position: Position; hasMoved: boolean } | null;
type BoardGrid = CellValue[][];

export function createInitialBoard(): BoardGrid {
  const grid: BoardGrid = [];
  for (let r = 0; r < 8; r++) {
    const row: CellValue[] = [];
    for (let c = 0; c < 8; c++) {
      row.push(null);
    }
    grid.push(row);
  }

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
    const blackBackPiece = makePiece(backRankOrder[col], Color.Black, 0, col);
    grid[0][col] = { type: blackBackPiece.type, color: blackBackPiece.color, id: blackBackPiece.id, position: blackBackPiece.position, hasMoved: blackBackPiece.hasMoved };

    const blackPawn = makePiece(PieceType.Pawn, Color.Black, 1, col);
    grid[1][col] = { type: blackPawn.type, color: blackPawn.color, id: blackPawn.id, position: blackPawn.position, hasMoved: blackPawn.hasMoved };

    const whitePawn = makePiece(PieceType.Pawn, Color.White, 6, col);
    grid[6][col] = { type: whitePawn.type, color: whitePawn.color, id: whitePawn.id, position: whitePawn.position, hasMoved: whitePawn.hasMoved };

    const whiteBackPiece = makePiece(backRankOrder[col], Color.White, 7, col);
    grid[7][col] = { type: whiteBackPiece.type, color: whiteBackPiece.color, id: whiteBackPiece.id, position: whiteBackPiece.position, hasMoved: whiteBackPiece.hasMoved };
  }

  return grid;
}

export function createInitialBoardState(): Board {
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

  for (let col = 0; col <= 7; col++) {
    pieces.push(makePiece(backRankOrder[col], Color.Black, 0, col));
    pieces.push(makePiece(PieceType.Pawn, Color.Black, 1, col));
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

export function getPieceAt(pieces: Piece[], row: number, col: number): Piece | null {
  if (typeof row !== "number" || typeof col !== "number") {
    throw new TypeError("row and col must be numbers");
  }
  const found = pieces.find(
    (p) => p.position.row === row && p.position.col === col
  );
  return found ?? null;
}

export function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row <= 7 && col >= 0 && col <= 7;
}

export function cloneBoard(board: Board): Board {
  return {
    pieces: board.pieces.map((p) => ({
      ...p,
      position: { ...p.position },
    })),
    currentTurn: board.currentTurn,
    enPassantTarget: board.enPassantTarget
      ? { ...board.enPassantTarget }
      : null,
    halfMoveClock: board.halfMoveClock,
    fullMoveNumber: board.fullMoveNumber,
    positionHistory: [...board.positionHistory],
  };
}

export function serializePosition(board: Board): string {
  const pieceParts = board.pieces
    .map(
      (p) => `${p.type}${p.color}${p.position.row}${p.position.col}${p.hasMoved ? 1 : 0}`
    )
    .sort()
    .join(",");
  const ep = board.enPassantTarget
    ? `${board.enPassantTarget.row}${board.enPassantTarget.col}`
    : "-";
  return `${pieceParts}|${board.currentTurn}|${ep}`;
}

// ─── Pseudo-Legal Move Generation ─────────────────────────────────────────────

function getPawnMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.Pawn) {
    throw new TypeError("getPawnMoves called with non-pawn piece");
  }
  const moves: Move[] = [];
  const { row, col } = piece.position;
  const dir = piece.color === Color.White ? -1 : 1;
  const startRow = piece.color === Color.White ? 6 : 1;
  const promotionRow = piece.color === Color.White ? 0 : 7;

  // Single push
  const oneForward = row + dir;
  if (isInBounds(oneForward, col)) {
    const blockingPiece = getPieceAt(board.pieces, oneForward, col);
    if (blockingPiece === null) {
      if (oneForward === promotionRow) {
        for (const pt of [PieceType.Queen, PieceType.Rook, PieceType.Bishop, PieceType.Knight]) {
          moves.push({
            from: { row, col },
            to: { row: oneForward, col },
            piece,
            isPromotion: true,
            promotionPiece: pt,
          });
        }
      } else {
        moves.push({ from: { row, col }, to: { row: oneForward, col }, piece });
      }

      // Double push
      if (row === startRow) {
        const twoForward = row + 2 * dir;
        if (isInBounds(twoForward, col)) {
          const blockingPiece2 = getPieceAt(board.pieces, twoForward, col);
          if (blockingPiece2 === null) {
            moves.push({ from: { row, col }, to: { row: twoForward, col }, piece });
          }
        }
      }
    }
  }

  // Captures
  for (const dCol of [-1, 1]) {
    const captureCol = col + dCol;
    const captureRow = row + dir;
    if (!isInBounds(captureRow, captureCol)) continue;

    const target = getPieceAt(board.pieces, captureRow, captureCol);
    if (target !== null && target.color !== piece.color) {
      if (captureRow === promotionRow) {
        for (const pt of [PieceType.Queen, PieceType.Rook, PieceType.Bishop, PieceType.Knight]) {
          moves.push({
            from: { row, col },
            to: { row: captureRow, col: captureCol },
            piece,
            capturedPiece: target,
            isPromotion: true,
            promotionPiece: pt,
          });
        }
      } else {
        moves.push({
          from: { row, col },
          to: { row: captureRow, col: captureCol },
          piece,
          capturedPiece: target,
        });
      }
    }

    // En passant
    if (board.enPassantTarget !== null) {
      const ep = board.enPassantTarget;
      if (ep.row === captureRow && ep.col === captureCol) {
        const capturedPawnRow = row;
        const capturedPawn = getPieceAt(board.pieces, capturedPawnRow, captureCol);
        if (capturedPawn !== null) {
          moves.push({
            from: { row, col },
            to: { row: captureRow, col: captureCol },
            piece,
            capturedPiece: capturedPawn,
            isEnPassant: true,
          });
        }
      }
    }
  }

  return moves;
}

function getKnightMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.Knight) {
    throw new TypeError("getKnightMoves called with non-knight piece");
  }
  const moves: Move[] = [];
  const { row, col } = piece.position;
  const deltas = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];

  for (const [dr, dc] of deltas) {
    const r = row + dr;
    const c = col + dc;
    if (!isInBounds(r, c)) continue;
    const target = getPieceAt(board.pieces, r, c);
    if (target !== null && target.color === piece.color) continue;
    moves.push({
      from: { row, col },
      to: { row: r, col: c },
      piece,
      capturedPiece: target ?? undefined,
    });
  }

  return moves;
}

function getSlidingMoves(piece: Piece, board: Board, directions: [number, number][]): Move[] {
  const moves: Move[] = [];
  const { row, col } = piece.position;

  for (const [dr, dc] of directions) {
    let r = row + dr;
    let c = col + dc;
    while (isInBounds(r, c)) {
      const target = getPieceAt(board.pieces, r, c);
      if (target !== null) {
        if (target.color !== piece.color) {
          moves.push({
            from: { row, col },
            to: { row: r, col: c },
            piece,
            capturedPiece: target,
          });
        }
        break;
      }
      moves.push({ from: { row, col }, to: { row: r, col: c }, piece });
      r += dr;
      c += dc;
    }
  }

  return moves;
}

function getBishopMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.Bishop) {
    throw new TypeError("getBishopMoves called with non-bishop piece");
  }
  return getSlidingMoves(piece, board, [[-1, -1], [-1, 1], [1, -1], [1, 1]]);
}

function getRookMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.Rook) {
    throw new TypeError("getRookMoves called with non-rook piece");
  }
  return getSlidingMoves(piece, board, [[-1, 0], [1, 0], [0, -1], [0, 1]]);
}

function getQueenMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.Queen) {
    throw new TypeError("getQueenMoves called with non-queen piece");
  }
  return getSlidingMoves(piece, board, [
    [-1, -1], [-1, 1], [1, -1], [1, 1],
    [-1, 0], [1, 0], [0, -1], [0, 1],
  ]);
}

function getKingMoves(piece: Piece, board: Board): Move[] {
  if (piece.type !== PieceType.King) {
    throw new TypeError("getKingMoves called with non-king piece");
  }
  const moves: Move[] = [];
  const { row, col } = piece.position;

  const deltas = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1],
  ];

  for (const [dr, dc] of deltas) {
    const r = row + dr;
    const c = col + dc;
    if (!isInBounds(r, c)) continue;
    const target = getPieceAt(board.pieces, r, c);
    if (target !== null && target.color === piece.color) continue;
    moves.push({
      from: { row, col },
      to: { row: r, col: c },
      piece,
      capturedPiece: target ?? undefined,
    });
  }

  // Castling
  if (!piece.hasMoved) {
    const backRank = piece.color === Color.White ? 7 : 0;

    // Kingside castling
    const kingsideRook = getPieceAt(board.pieces, backRank, 7);
    if (
      kingsideRook !== null &&
      kingsideRook.type === PieceType.Rook &&
      kingsideRook.color === piece.color &&
      !kingsideRook.hasMoved
    ) {
      const f1 = getPieceAt(board.pieces, backRank, 5);
      const g1 = getPieceAt(board.pieces, backRank, 6);
      if (f1 === null && g1 === null) {
        moves.push({
          from: { row, col },
          to: { row: backRank, col: 6 },
          piece,
          isCastling: true,
          castlingRookFrom: { row: backRank, col: 7 },
          castlingRookTo: { row: backRank, col: 5 },
        });
      }
    }

    // Queenside castling
    const queensideRook = getPieceAt(board.pieces, backRank, 0);
    if (
      queensideRook !== null &&
      queensideRook.type === PieceType.Rook &&
      queensideRook.color === piece.color &&
      !queensideRook.hasMoved
    ) {
      const b1 = getPieceAt(board.pieces, backRank, 1);
      const c1 = getPieceAt(board.pieces, backRank, 2);
      const d1 = getPieceAt(board.pieces, backRank, 3);
      if (b1 === null && c1 === null && d1 === null) {
        moves.push({
          from: { row, col },
          to: { row: backRank, col: 2 },
          piece,
          isCastling: true,
          castlingRookFrom: { row: backRank, col: 0 },
          castlingRookTo: { row: backRank, col: 3 },
        });
      }
    }
  }

  return moves;
}

export function getPseudoLegalMoves(piece: Piece, board: Board): Move[] {
  if (typeof piece !== "object" || piece === null) {
    throw new TypeError("piece must be a non-null object");
  }
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }

  switch (piece.type) {
    case PieceType.Pawn:
      return getPawnMoves(piece, board);
    case PieceType.Knight:
      return getKnightMoves(piece, board);
    case PieceType.Bishop:
      return getBishopMoves(piece, board);
    case PieceType.Rook:
      return getRookMoves(piece, board);
    case PieceType.Queen:
      return getQueenMoves(piece, board);
    case PieceType.King:
      return getKingMoves(piece, board);
    default:
      throw new Error(`Unknown piece type: ${(piece as Piece).type}`);
  }
}

// ─── Apply Move (for simulation) ──────────────────────────────────────────────

export function applyMoveToBoard(board: Board, move: Move): Board {
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }
  if (typeof move !== "object" || move === null) {
    throw new TypeError("move must be a non-null object");
  }

  const next = cloneBoard(board);

  // Remove captured piece
  if (move.capturedPiece !== undefined) {
    const capturedId = move.capturedPiece.id;
    next.pieces = next.pieces.filter((p) => p.id !== capturedId);
  }

  // Move the piece
  const movingPiece = next.pieces.find((p) => p.id === move.piece.id);
  if (movingPiece === null || movingPiece === undefined) {
    throw new Error(`Piece with id ${move.piece.id} not found on board`);
  }
  movingPiece.position = { ...move.to };
  movingPiece.hasMoved = true;

  // Handle promotion
  if (move.isPromotion === true && move.promotionPiece !== undefined) {
    movingPiece.type = move.promotionPiece;
  }

  // Handle castling: move the rook
  if (
    move.isCastling === true &&
    move.castlingRookFrom !== undefined &&
    move.castlingRookTo !== undefined
  ) {
    const rookFrom = move.castlingRookFrom;
    const rookTo = move.castlingRookTo;
    const rook = next.pieces.find(
      (p) =>
        p.position.row === rookFrom.row &&
        p.position.col === rookFrom.col &&
        p.type === PieceType.Rook
    );
    if (rook !== null && rook !== undefined) {
      rook.position = { ...rookTo };
      rook.hasMoved = true;
    }
  }

  // Update en passant target
  if (
    move.piece.type === PieceType.Pawn &&
    Math.abs(move.from.row - move.to.row) === 2
  ) {
    next.enPassantTarget = {
      row: (move.from.row + move.to.row) / 2,
      col: move.from.col,
    };
  } else {
    next.enPassantTarget = null;
  }

  // Update clocks and turn
  if (
    move.piece.type === PieceType.Pawn ||
    move.capturedPiece !== undefined
  ) {
    next.halfMoveClock = 0;
  } else {
    next.halfMoveClock += 1;
  }

  if (board.currentTurn === Color.Black) {
    next.fullMoveNumber += 1;
  }

  next.currentTurn =
    board.currentTurn === Color.White ? Color.Black : Color.White;

  // Record position
  const posKey = serializePosition(next);
  next.positionHistory = [...board.positionHistory, posKey];

  return next;
}

// ─── Check Detection ──────────────────────────────────────────────────────────

export function isSquareAttackedBy(
  board: Board,
  row: number,
  col: number,
  attackerColor: Color
): boolean {
  if (!isInBounds(row, col)) {
    throw new Error(`Position (${row}, ${col}) is out of board bounds`);
  }

  const attackers = board.pieces.filter((p) => p.color === attackerColor);

  for (const attacker of attackers) {
    const pseudoMoves = getPseudoLegalMoves(attacker, board);
    for (const move of pseudoMoves) {
      if (move.to.row === row && move.to.col === col) {
        // Skip castling moves — they don't directly attack squares by capture
        if (move.isCastling === true) continue;
        return true;
      }
    }
  }

  return false;
}

export function isInCheck(board: Board, color: Color): boolean {
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }
  if (color !== Color.White && color !== Color.Black) {
    throw new TypeError("color must be Color.White or Color.Black");
  }

  const king = board.pieces.find(
    (p) => p.type === PieceType.King && p.color === color
  );

  if (king === null || king === undefined) {
    throw new Error(`No ${color} king found on the board`);
  }

  const opponentColor = color === Color.White ? Color.Black : Color.White;
  return isSquareAttackedBy(board, king.position.row, king.position.col, opponentColor);
}

// ─── Legal Move Filtering ─────────────────────────────────────────────────────

function isCastlingMoveLegal(board: Board, move: Move): boolean {
  if (move.isCastling !== true) return true;

  const piece = move.piece;
  const opponentColor = piece.color === Color.White ? Color.Black : Color.White;

  // King must not be in check currently
  if (isInCheck(board, piece.color)) return false;

  // King must not pass through an attacked square
  const { col: fromCol } = move.from;
  const { col: toCol } = move.to;
  const row = move.from.row;

  const direction = toCol > fromCol ? 1 : -1;
  let col = fromCol + direction;
  while (col !== toCol) {
    if (isSquareAttackedBy(board, row, col, opponentColor)) return false;
    col += direction;
  }

  return true;
}

export function getLegalMoves(piece: Piece, board: Board): Move[] {
  if (typeof piece !== "object" || piece === null) {
    throw new TypeError("piece must be a non-null object");
  }
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }

  const pseudoMoves = getPseudoLegalMoves(piece, board);
  const legalMoves: Move[] = [];

  for (const move of pseudoMoves) {
    // Additional check for castling: king cannot pass through check
    if (move.isCastling === true) {
      if (!isCastlingMoveLegal(board, move)) continue;
    }

    // Apply the move and check if own king is left in check
    try {
      const nextBoard = applyMoveToBoard(board, move);
      if (!isInCheck(nextBoard, piece.color)) {
        legalMoves.push(move);
      }
    } catch {
      // If applying the move throws, skip it
      continue;
    }
  }

  return legalMoves;
}

// ─── All Legal Moves for a Color ──────────────────────────────────────────────

export function getAllLegalMoves(board: Board, color: Color): Move[] {
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }
  if (color !== Color.White && color !== Color.Black) {
    throw new TypeError("color must be Color.White or Color.Black");
  }

  const colorPieces = board.pieces.filter((p) => p.color === color);
  const allMoves: Move[] = [];

  for (const piece of colorPieces) {
    const moves = getLegalMoves(piece, board);
    allMoves.push(...moves);
  }

  return allMoves;
}

// ─── Pin Detection ────────────────────────────────────────────────────────────

export interface PinInfo {
  pinnedPiece: Piece;
  pinDirection: [number, number];
  pinningPiece: Piece;
}

export function getAbsolutePins(board: Board, color: Color): PinInfo[] {
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }
  if (color !== Color.White && color !== Color.Black) {
    throw new TypeError("color must be Color.White or Color.Black");
  }

  const king = board.pieces.find(
    (p) => p.type === PieceType.King && p.color === color
  );

  if (king === null || king === undefined) {
    throw new Error(`No ${color} king found on the board`);
  }

  const pins: PinInfo[] = [];
  const opponentColor = color === Color.White ? Color.Black : Color.White;

  // Check all 8 directions from the king
  const directions: [number, number][] = [
    [-1, 0], [1, 0], [0, -1], [0, 1],
    [-1, -1], [-1, 1], [1, -1], [1, 1],
  ];

  for (const [dr, dc] of directions) {
    const isDiagonal = dr !== 0 && dc !== 0;
    let r = king.position.row + dr;
    let c = king.position.col + dc;
    let friendlyPiece: Piece | null = null;

    while (isInBounds(r, c)) {
      const piece = getPieceAt(board.pieces, r, c);

      if (piece !== null) {
        if (piece.color === color) {
          if (friendlyPiece === null) {
            friendlyPiece = piece;
          } else {
            // Two friendly pieces in this direction; no pin possible
            break;
          }
        } else {
          // Opponent piece
          if (friendlyPiece !== null) {
            // Check if this opponent piece can pin along this direction
            const canPin =
              piece.type === PieceType.Queen ||
              (isDiagonal && piece.type === PieceType.Bishop) ||
              (!isDiagonal && piece.type === PieceType.Rook);

            if (canPin) {
              pins.push({
                pinnedPiece: friendlyPiece,
                pinDirection: [dr, dc],
                pinningPiece: piece,
              });
            }
          }
          break;
        }
      }

      r += dr;
      c += dc;
    }
  }

  return pins;
}

// ─── Game Status Detection ─────────────────────────────────────────────────────

import { DrawReason, GameStatus } from "./types";

export interface GameResult {
  status: GameStatus;
  drawReason?: DrawReason;
  winner?: Color;
}

export function detectGameStatus(board: Board): GameResult {
  if (typeof board !== "object" || board === null) {
    throw new TypeError("board must be a non-null object");
  }

  const currentColor = board.currentTurn;
  const legalMoves = getAllLegalMoves(board, currentColor);
  const inCheck = isInCheck(board, currentColor);

  if (legalMoves.length === 0) {
    if (inCheck) {
      const winner = currentColor === Color.White ? Color.Black : Color.White;
      return { status: GameStatus.Checkmate, winner };
    } else {
      return { status: GameStatus.Stalemate, drawReason: DrawReason.Stalemate };
    }
  }

  // Insufficient material check
  if (isInsufficientMaterial(board)) {
    return { status: GameStatus.Draw, drawReason: DrawReason.InsufficientMaterial };
  }

  // Fifty-move rule
  if (board.halfMoveClock >= 100) {
    return { status: GameStatus.Draw, drawReason: DrawReason.FiftyMoveRule };
  }

  // Threefold repetition
  if (hasThreefoldRepetition(board)) {
    return { status: GameStatus.Draw, drawReason: DrawReason.ThreefoldRepetition };
  }

  if (inCheck) {
    return { status: GameStatus.Check };
  }

  return { status: GameStatus.Active };
}

function isInsufficientMaterial(board: Board): boolean {
  const pieces = board.pieces;

  // Only kings
  if (pieces.length === 2) return true;

  // King + bishop vs King or King + knight vs King
  if (pieces.length === 3) {
    const nonKings = pieces.filter((p) => p.type !== PieceType.King);
    if (nonKings.length === 1) {
      const piece = nonKings[0];
      if (piece !== undefined && (piece.type === PieceType.Bishop || piece.type === PieceType.Knight)) {
        return true;
      }
    }
  }

  // King + bishop vs King + bishop (same color squares)
  if (pieces.length === 4) {
    const whitePieces = pieces.filter((p) => p.color === Color.White);
    const blackPieces = pieces.filter((p) => p.color === Color.Black);
    const whiteNonKing = whitePieces.filter((p) => p.type !== PieceType.King);
    const blackNonKing = blackPieces.filter((p) => p.type !== PieceType.King);

    if (whiteNonKing.length === 1 && blackNonKing.length === 1) {
      const wb = whiteNonKing[0];
      const bb = blackNonKing[0];
      if (
        wb !== undefined &&
        bb !== undefined &&
        wb.type === PieceType.Bishop &&
        bb.type === PieceType.Bishop
      ) {
        const wSquareColor = (wb.position.row + wb.position.col) % 2;
        const bSquareColor = (bb.position.row + bb.position.col) % 2;
        if (wSquareColor === bSquareColor) return true;
      }
    }
  }

  return false;
}

function hasThreefoldRepetition(board: Board): boolean {
  const history = board.positionHistory;
  if (history.length < 8) return false;

  const currentPos = history[history.length - 1];
  if (currentPos === undefined) return false;

  let count = 0;
  for (const pos of history) {
    if (pos === currentPos) count += 1;
  }

  return count >= 3;
}