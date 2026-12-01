// bloom-deps:
import React, { useCallback, useEffect, useRef } from "react";
import { Color, GameStatus, PieceType } from "./types";
import type { GameState, Move } from "./gameEngine";

// ─── Piece Unicode symbols ────────────────────────────────────────────────────

const PIECE_SYMBOLS: Record<Color, Record<PieceType, string>> = {
  [Color.White]: {
    [PieceType.King]: "♔",
    [PieceType.Queen]: "♕",
    [PieceType.Rook]: "♖",
    [PieceType.Bishop]: "♗",
    [PieceType.Knight]: "♘",
    [PieceType.Pawn]: "♙",
  },
  [Color.Black]: {
    [PieceType.King]: "♚",
    [PieceType.Queen]: "♛",
    [PieceType.Rook]: "♜",
    [PieceType.Bishop]: "♝",
    [PieceType.Knight]: "♞",
    [PieceType.Pawn]: "♟",
  },
};

// ─── Piece value for sorting captured pieces ──────────────────────────────────

const PIECE_VALUE: Record<PieceType, number> = {
  [PieceType.Queen]: 9,
  [PieceType.Rook]: 5,
  [PieceType.Bishop]: 3,
  [PieceType.Knight]: 3,
  [PieceType.Pawn]: 1,
  [PieceType.King]: 0,
};

// ─── Algebraic notation helper ────────────────────────────────────────────────

function colToFile(col: number): string {
  if (typeof col !== "number") {
    throw new TypeError("col must be a number");
  }
  if (col < 0 || col > 7) {
    throw new Error(`col ${col} is out of board bounds`);
  }
  return String.fromCharCode(97 + col); // 'a' + col
}

function rowToRank(row: number): string {
  if (typeof row !== "number") {
    throw new TypeError("row must be a number");
  }
  if (row < 0 || row > 7) {
    throw new Error(`row ${row} is out of board bounds`);
  }
  return String(8 - row);
}

function pieceTypeToLetter(type: PieceType): string {
  if (typeof type !== "string") {
    throw new TypeError("type must be a string");
  }
  switch (type) {
    case PieceType.King:
      return "K";
    case PieceType.Queen:
      return "Q";
    case PieceType.Rook:
      return "R";
    case PieceType.Bishop:
      return "B";
    case PieceType.Knight:
      return "N";
    case PieceType.Pawn:
      return "";
    default:
      return "";
  }
}

function moveToAlgebraic(move: Move, gameStatus: GameStatus): string {
  if (!move) {
    throw new Error("move must be defined");
  }
  if (!move.piece) {
    throw new Error("move.piece must be defined");
  }

  try {
    // Castling
    if (move.isCastling) {
      const castlingRookTo = move.castlingRookTo;
      if (castlingRookTo === null || castlingRookTo === undefined) {
        throw new Error("castlingRookTo must be defined for castling move");
      }
      // Kingside: rook ends on col 5; Queenside: rook ends on col 3
      const isKingside = castlingRookTo.col >= 5;
      const notation = isKingside ? "O-O" : "O-O-O";
      if (gameStatus === GameStatus.Checkmate) return notation + "#";
      if (gameStatus === GameStatus.Check) return notation + "+";
      return notation;
    }

    const pieceLetter = pieceTypeToLetter(move.piece.type);
    const fromFile = colToFile(move.from.col);
    const toFile = colToFile(move.to.col);
    const toRank = rowToRank(move.to.row);

    let capture = "";
    if (move.capturedPiece !== null && move.capturedPiece !== undefined) {
      capture = "x";
    } else if (move.isEnPassant) {
      capture = "x";
    }

    // Pawn moves
    if (move.piece.type === PieceType.Pawn) {
      let notation = "";
      if (capture) {
        notation = fromFile + "x" + toFile + toRank;
      } else {
        notation = toFile + toRank;
      }

      // Promotion
      if (move.isPromotion && move.promotionPiece !== null && move.promotionPiece !== undefined) {
        notation += "=" + pieceTypeToLetter(move.promotionPiece);
      }

      if (gameStatus === GameStatus.Checkmate) return notation + "#";
      if (gameStatus === GameStatus.Check) return notation + "+";
      return notation;
    }

    // Other pieces
    const notation = pieceLetter + capture + toFile + toRank;
    if (gameStatus === GameStatus.Checkmate) return notation + "#";
    if (gameStatus === GameStatus.Check) return notation + "+";
    return notation;
  } catch (err) {
    if (err instanceof TypeError) throw err;
    throw new Error(
      `Failed to convert move to algebraic notation: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

// ─── Status message helper ────────────────────────────────────────────────────

function getStatusMessage(gameState: GameState): string {
  if (!gameState) {
    throw new Error("gameState must be defined");
  }

  const { status, drawReason, board } = gameState;

  if (!board) {
    throw new Error("gameState.board must be defined");
  }

  switch (status) {
    case GameStatus.Checkmate: {
      // The player whose turn it is has been checkmated; the other player wins
      const winner = board.currentTurn === Color.White ? "Black" : "White";
      return `Checkmate! ${winner} wins!`;
    }
    case GameStatus.Stalemate:
      return "Stalemate! It's a draw.";
    case GameStatus.Draw: {
      if (drawReason !== null && drawReason !== undefined) {
        switch (drawReason) {
          case "insufficient_material":
            return "Draw by insufficient material.";
          case "threefold_repetition":
            return "Draw by threefold repetition.";
          case "fifty_move_rule":
            return "Draw by fifty-move rule.";
          case "agreement":
            return "Draw by agreement.";
          default:
            return "It's a draw.";
        }
      }
      return "It's a draw.";
    }
    case GameStatus.Check:
      return `${board.currentTurn === Color.White ? "White" : "Black"} is in check!`;
    case GameStatus.Active:
    default:
      return "";
  }
}

// ─── Props interface ──────────────────────────────────────────────────────────

export interface GameInfoPanelProps {
  gameState: GameState;
  moveHistory: Move[];
  onRestart: () => void;
}

// ─── GameInfoPanel component ──────────────────────────────────────────────────

const GameInfoPanel: React.FC<GameInfoPanelProps> = ({ gameState, moveHistory, onRestart }) => {
  if (!gameState) {
    throw new Error("gameState prop must be defined");
  }
  if (!Array.isArray(moveHistory)) {
    throw new TypeError("moveHistory prop must be an array");
  }
  if (typeof onRestart !== "function") {
    throw new TypeError("onRestart prop must be a function");
  }

  const moveListRef = useRef<HTMLDivElement>(null);

  // Auto-scroll move history to bottom when new moves are added
  useEffect(() => {
    const el = moveListRef.current;
    if (el !== null && el !== undefined) {
      el.scrollTop = el.scrollHeight;
    }
  }, [moveHistory.length]);

  const { board, status } = gameState;

  if (!board) {
    throw new Error("gameState.board must be defined");
  }

  // Determine if the game is over
  const isGameOver =
    status === GameStatus.Checkmate ||
    status === GameStatus.Stalemate ||
    status === GameStatus.Draw;

  // Captured pieces: collect from move history
  const capturedByWhite: Move["capturedPiece"][] = [];
  const capturedByBlack: Move["capturedPiece"][] = [];

  for (const move of moveHistory) {
    if (!move) continue;

    // En passant capture
    if (move.isEnPassant && move.piece) {
      // The captured pawn is of the opposite color
      const capturedColor = move.piece.color === Color.White ? Color.Black : Color.White;
      const fakePawn = {
        id: "ep-" + move.from.row + "-" + move.from.col,
        type: PieceType.Pawn,
        color: capturedColor,
        position: move.to,
        hasMoved: true,
      };
      if (move.piece.color === Color.White) {
        capturedByWhite.push(fakePawn);
      } else {
        capturedByBlack.push(fakePawn);
      }
      continue;
    }

    const captured = move.capturedPiece;
    if (captured === null || captured === undefined) continue;

    // The capturing piece's color determines who "has" the captured piece
    if (move.piece && move.piece.color === Color.White) {
      capturedByWhite.push(captured);
    } else if (move.piece && move.piece.color === Color.Black) {
      capturedByBlack.push(captured);
    }
  }

  // Sort captured pieces by value (descending)
  const sortCaptured = (pieces: typeof capturedByWhite) =>
    [...pieces].sort((a, b) => {
      if (a === null || a === undefined) return 1;
      if (b === null || b === undefined) return -1;
      return (PIECE_VALUE[b.type] ?? 0) - (PIECE_VALUE[a.type] ?? 0);
    });

  const sortedCapturedByWhite = sortCaptured(capturedByWhite);
  const sortedCapturedByBlack = sortCaptured(capturedByBlack);

  // Status message
  const statusMessage = getStatusMessage(gameState);

  // Current turn display
  const currentTurnLabel =
    board.currentTurn === Color.White ? "White's Turn" : "Black's Turn";

  // Pair moves into rows: [white move, black move?]
  const movePairs: Array<{ white?: Move; black?: Move; number: number }> = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    const whiteMove = moveHistory[i];
    const blackMove = moveHistory[i + 1];
    movePairs.push({
      number: Math.floor(i / 2) + 1,
      white: whiteMove,
      black: blackMove,
    });
  }

  const handleRestart = useCallback(() => {
    try {
      onRestart();
    } catch (err) {
      throw new Error(
        `Failed to restart game: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }, [onRestart]);

  const renderCapturedPieces = (
    pieces: typeof capturedByWhite,
    capturedBy: Color
  ) => {
    const label = capturedBy === Color.White ? "White captured:" : "Black captured:";
    return React.createElement(
      "div",
      {
        style: styles.capturedSection,
        "data-testid": `captured-by-${capturedBy}`,
      },
      React.createElement("span", { style: styles.capturedLabel }, label),
      React.createElement(
        "span",
        { style: styles.capturedPieces },
        pieces.length === 0 &&
          React.createElement("span", { style: styles.noCaptured }, "—"),
        pieces.map((piece, idx) => {
          if (piece === null || piece === undefined) return null;
          const symbol = PIECE_SYMBOLS[piece.color]?.[piece.type];
          if (!symbol) return null;
          return React.createElement(
            "span",
            {
              key: `captured-${capturedBy}-${idx}`,
              style: styles.capturedPiece,
              title: `${piece.color} ${piece.type}`,
            },
            symbol
          );
        })
      )
    );
  };

  return React.createElement(
    "div",
    { style: styles.container, "data-testid": "game-info-panel" },

    // Turn Indicator
    React.createElement(
      "div",
      {
        style: {
          ...styles.turnIndicator,
          backgroundColor: isGameOver
            ? "#6b7280"
            : board.currentTurn === Color.White
            ? "#f9fafb"
            : "#1f2937",
          color: isGameOver
            ? "#f9fafb"
            : board.currentTurn === Color.White
            ? "#1f2937"
            : "#f9fafb",
          borderColor: board.currentTurn === Color.White ? "#d1d5db" : "#374151",
        },
        "data-testid": "turn-indicator",
      },
      isGameOver
        ? React.createElement("span", null, "Game Over")
        : React.createElement(
            React.Fragment,
            null,
            React.createElement("span", {
              style: {
                ...styles.turnDot,
                backgroundColor:
                  board.currentTurn === Color.White ? "#1f2937" : "#f9fafb",
              },
            }),
            React.createElement("span", null, currentTurnLabel)
          )
    ),

    // Status Message
    statusMessage.length > 0 &&
      React.createElement(
        "div",
        {
          style: {
            ...styles.statusMessage,
            backgroundColor:
              status === GameStatus.Checkmate
                ? "#dc2626"
                : status === GameStatus.Check
                ? "#f59e0b"
                : "#3b82f6",
          },
          "data-testid": "status-message",
        },
        statusMessage
      ),

    // Captured Pieces
    React.createElement(
      "div",
      { style: styles.section, "data-testid": "captured-pieces-section" },
      React.createElement("div", { style: styles.sectionTitle }, "Captured Pieces"),
      renderCapturedPieces(sortedCapturedByWhite, Color.White),
      renderCapturedPieces(sortedCapturedByBlack, Color.Black)
    ),

    // Move History
    React.createElement(
      "div",
      { style: styles.section, "data-testid": "move-history-section" },
      React.createElement("div", { style: styles.sectionTitle }, "Move History"),
      React.createElement(
        "div",
        {
          ref: moveListRef,
          style: styles.moveList,
          "data-testid": "move-history-list",
        },
        movePairs.length === 0 &&
          React.createElement("div", { style: styles.noMoves }, "No moves yet."),
        movePairs.map((pair) => {
          const whiteMoveNotation =
            pair.white !== null && pair.white !== undefined
              ? (() => {
                  try {
                    const isLastMove =
                      moveHistory[moveHistory.length - 1] === pair.white ||
                      moveHistory[moveHistory.length - 1] === pair.black;
                    const moveStatus =
                      isLastMove && pair.white === moveHistory[moveHistory.length - 1]
                        ? status
                        : GameStatus.Active;
                    return moveToAlgebraic(pair.white, moveStatus);
                  } catch {
                    return "?";
                  }
                })()
              : "";

          const blackMoveNotation =
            pair.black !== null && pair.black !== undefined
              ? (() => {
                  try {
                    const isLastMove =
                      moveHistory[moveHistory.length - 1] === pair.black;
                    const moveStatus = isLastMove ? status : GameStatus.Active;
                    return moveToAlgebraic(pair.black, moveStatus);
                  } catch {
                    return "?";
                  }
                })()
              : "";

          return React.createElement(
            "div",
            {
              key: `move-pair-${pair.number}`,
              style: styles.movePairRow,
              "data-testid": `move-pair-${pair.number}`,
            },
            React.createElement(
              "span",
              { style: styles.moveNumber },
              pair.number + "."
            ),
            React.createElement(
              "span",
              { style: styles.moveWhite, "data-testid": `move-white-${pair.number}` },
              whiteMoveNotation
            ),
            React.createElement(
              "span",
              { style: styles.moveBlack, "data-testid": `move-black-${pair.number}` },
              blackMoveNotation
            )
          );
        })
      )
    ),

    // Restart Button
    React.createElement(
      "button",
      {
        style: styles.restartButton,
        onClick: handleRestart,
        "data-testid": "restart-button",
        type: "button",
        onMouseOver: (e: React.MouseEvent<HTMLButtonElement>) => {
          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#1d4ed8";
        },
        onMouseOut: (e: React.MouseEvent<HTMLButtonElement>) => {
          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#2563eb";
        },
      },
      "Restart Game"
    )
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    padding: "16px",
    backgroundColor: "#111827",
    borderRadius: "8px",
    minWidth: "220px",
    maxWidth: "280px",
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    color: "#f9fafb",
    boxSizing: "border-box",
  },
  turnIndicator: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 14px",
    borderRadius: "6px",
    fontWeight: 700,
    fontSize: "15px",
    border: "2px solid",
    transition: "background-color 0.2s, color 0.2s",
  },
  turnDot: {
    width: "10px",
    height: "10px",
    borderRadius: "50%",
    flexShrink: 0,
  },
  statusMessage: {
    padding: "8px 12px",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "13px",
    textAlign: "center",
    color: "#ffffff",
  },
  section: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  },
  sectionTitle: {
    fontSize: "11px",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "#9ca3af",
    borderBottom: "1px solid #374151",
    paddingBottom: "4px",
  },
  capturedSection: {
    display: "flex",
    flexDirection: "column",
    gap: "2px",
  },
  capturedLabel: {
    fontSize: "11px",
    color: "#9ca3af",
  },
  capturedPieces: {
    display: "flex",
    flexWrap: "wrap",
    gap: "1px",
    minHeight: "22px",
    alignItems: "center",
  },
  capturedPiece: {
    fontSize: "18px",
    lineHeight: 1,
    cursor: "default",
  },
  noCaptured: {
    fontSize: "13px",
    color: "#6b7280",
  },
  moveList: {
    maxHeight: "200px",
    overflowY: "auto",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    backgroundColor: "#1f2937",
    borderRadius: "4px",
    padding: "6px 8px",
  },
  noMoves: {
    fontSize: "12px",
    color: "#6b7280",
    textAlign: "center",
    padding: "8px 0",
  },
  movePairRow: {
    display: "grid",
    gridTemplateColumns: "24px 1fr 1fr",
    gap: "4px",
    fontSize: "13px",
    fontFamily: "'Courier New', monospace",
    padding: "2px 0",
  },
  moveNumber: {
    color: "#9ca3af",
    textAlign: "right",
  },
  moveWhite: {
    color: "#f9fafb",
    paddingLeft: "4px",
  },
  moveBlack: {
    color: "#d1d5db",
    paddingLeft: "4px",
  },
  restartButton: {
    padding: "10px 16px",
    backgroundColor: "#2563eb",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
    transition: "background-color 0.15s",
    marginTop: "4px",
  },
};

export default GameInfoPanel;