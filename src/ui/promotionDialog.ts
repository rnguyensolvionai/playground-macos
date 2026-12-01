// bloom-deps: react@^18 react-dom@^18

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Color, PieceType } from "../types";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PromotionDialogProps {
  isOpen: boolean;
  promotingColor: Color | null;
  onSelect: (pieceType: PieceType) => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const PROMOTION_PIECES: PieceType[] = [
  PieceType.Queen,
  PieceType.Rook,
  PieceType.Bishop,
  PieceType.Knight,
];

const PIECE_SYMBOLS: Record<Color, Record<PieceType, string>> = {
  [Color.White]: {
    [PieceType.King]: "\u2654",
    [PieceType.Queen]: "\u2655",
    [PieceType.Rook]: "\u2656",
    [PieceType.Bishop]: "\u2657",
    [PieceType.Knight]: "\u2658",
    [PieceType.Pawn]: "\u2659",
  },
  [Color.Black]: {
    [PieceType.King]: "\u265A",
    [PieceType.Queen]: "\u265B",
    [PieceType.Rook]: "\u265C",
    [PieceType.Bishop]: "\u265D",
    [PieceType.Knight]: "\u265E",
    [PieceType.Pawn]: "\u265F",
  },
};

const PIECE_LABELS: Record<PieceType, string> = {
  [PieceType.Queen]: "Queen",
  [PieceType.Rook]: "Rook",
  [PieceType.Bishop]: "Bishop",
  [PieceType.Knight]: "Knight",
  [PieceType.King]: "King",
  [PieceType.Pawn]: "Pawn",
};

// ─── Overlay styles ───────────────────────────────────────────────────────────

const overlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  backgroundColor: "rgba(0, 0, 0, 0.65)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 1000,
};

const dialogStyle: React.CSSProperties = {
  backgroundColor: "#2d2d2d",
  borderRadius: "12px",
  padding: "28px 32px",
  boxShadow: "0 8px 32px rgba(0, 0, 0, 0.5)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "20px",
  minWidth: "320px",
  userSelect: "none",
};

const titleStyle: React.CSSProperties = {
  color: "#f0f0f0",
  fontSize: "20px",
  fontWeight: 700,
  margin: 0,
  letterSpacing: "0.03em",
  fontFamily: "'Georgia', serif",
};

const subtitleStyle: React.CSSProperties = {
  color: "#aaa",
  fontSize: "14px",
  margin: 0,
  fontFamily: "sans-serif",
};

const piecesRowStyle: React.CSSProperties = {
  display: "flex",
  gap: "12px",
  justifyContent: "center",
};

function getPieceButtonStyle(hovered: boolean): React.CSSProperties {
  return {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "6px",
    padding: "14px 18px",
    borderRadius: "10px",
    border: hovered ? "2px solid #f0c040" : "2px solid #555",
    backgroundColor: hovered ? "#3a3010" : "#1e1e1e",
    cursor: "pointer",
    transition: "background-color 0.15s, border-color 0.15s, transform 0.1s",
    transform: hovered ? "scale(1.08)" : "scale(1)",
    outline: "none",
    color: "#f0f0f0",
    minWidth: "64px",
  };
}

const symbolStyle: React.CSSProperties = {
  fontSize: "40px",
  lineHeight: 1,
};

const labelStyle: React.CSSProperties = {
  fontSize: "11px",
  fontFamily: "sans-serif",
  color: "#ccc",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
};

// ─── Piece Button ─────────────────────────────────────────────────────────────

interface PieceButtonProps {
  pieceType: PieceType;
  color: Color;
  onSelect: (pieceType: PieceType) => void;
}

const PieceButton: React.FC<PieceButtonProps> = ({ pieceType, color, onSelect }) => {
  const [hovered, setHovered] = useState(false);

  const handleClick = useCallback(() => {
    if (typeof onSelect !== "function") {
      throw new TypeError("onSelect must be a function");
    }
    onSelect(pieceType);
  }, [onSelect, pieceType]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect(pieceType);
      }
    },
    [onSelect, pieceType]
  );

  const symbol = PIECE_SYMBOLS[color]?.[pieceType];
  if (!symbol) {
    return null;
  }

  return React.createElement(
    "button",
    {
      style: getPieceButtonStyle(hovered),
      onClick: handleClick,
      onKeyDown: handleKeyDown,
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocus: () => setHovered(true),
      onBlur: () => setHovered(false),
      "aria-label": `Promote to ${PIECE_LABELS[pieceType]}`,
      "data-testid": `promotion-${pieceType}`,
      type: "button",
    },
    React.createElement("span", { style: symbolStyle, "aria-hidden": "true" }, symbol),
    React.createElement("span", { style: labelStyle }, PIECE_LABELS[pieceType])
  );
};

// ─── Promotion Dialog ─────────────────────────────────────────────────────────

export const PromotionDialog: React.FC<PromotionDialogProps> = ({
  isOpen,
  promotingColor,
  onSelect,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);

  // Input validation
  if (typeof onSelect !== "function") {
    throw new TypeError("PromotionDialog: onSelect prop must be a function");
  }

  // Focus trap: when dialog opens, focus the first piece button
  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const timer = setTimeout(() => {
      const dialog = dialogRef.current;
      if (dialog === null) {
        return;
      }
      const firstButton = dialog.querySelector<HTMLButtonElement>("button");
      if (firstButton !== null) {
        firstButton.focus();
      }
    }, 50);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Keyboard trap: prevent Tab from leaving the dialog
  const handleOverlayKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isOpen) {
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        return;
      }
      if (e.key === "Tab") {
        const dialog = dialogRef.current;
        if (dialog === null) {
          return;
        }
        const focusable = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (first === undefined || last === undefined) {
          e.preventDefault();
          return;
        }
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    },
    [isOpen]
  );

  // Prevent clicks on overlay backdrop from closing dialog
  const handleOverlayClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
  }, []);

  const handleBackdropClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleSelect = useCallback(
    (pieceType: PieceType) => {
      if (promotingColor === null) {
        throw new Error("PromotionDialog: promotingColor is null during selection");
      }
      onSelect(pieceType);
    },
    [onSelect, promotingColor]
  );

  if (!isOpen) {
    return null;
  }

  if (promotingColor === null) {
    return null;
  }

  const colorLabel = promotingColor === Color.White ? "White" : "Black";

  return React.createElement(
    "div",
    {
      style: overlayStyle,
      onClick: handleBackdropClick,
      onKeyDown: handleOverlayKeyDown,
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "Pawn Promotion",
      "data-testid": "promotion-dialog-overlay",
    },
    React.createElement(
      "div",
      {
        ref: dialogRef,
        style: dialogStyle,
        onClick: handleOverlayClick,
        "data-testid": "promotion-dialog",
        role: "document",
      },
      React.createElement("p", { style: titleStyle }, "Pawn Promotion"),
      React.createElement("p", { style: subtitleStyle }, colorLabel + " \u2014 choose a piece"),
      React.createElement(
        "div",
        { style: piecesRowStyle, role: "group", "aria-label": "Promotion piece choices" },
        PROMOTION_PIECES.map((pieceType) =>
          React.createElement(PieceButton, {
            key: pieceType,
            pieceType: pieceType,
            color: promotingColor,
            onSelect: handleSelect,
          })
        )
      )
    )
  );
};

// ─── Hook: usePromotionDialog ─────────────────────────────────────────────────

export interface PromotionDialogState {
  isOpen: boolean;
  promotingColor: Color | null;
  pendingResolve: ((pieceType: PieceType) => void) | null;
}

export interface UsePromotionDialogReturn {
  dialogState: PromotionDialogState;
  requestPromotion: (color: Color) => Promise<PieceType>;
  handlePromotionSelect: (pieceType: PieceType) => void;
}

export function usePromotionDialog(): UsePromotionDialogReturn {
  const [dialogState, setDialogState] = useState<PromotionDialogState>({
    isOpen: false,
    promotingColor: null,
    pendingResolve: null,
  });

  const requestPromotion = useCallback((color: Color): Promise<PieceType> => {
    if (color !== Color.White && color !== Color.Black) {
      throw new TypeError(
        `usePromotionDialog.requestPromotion: invalid color "${String(color)}"`
      );
    }
    return new Promise<PieceType>((resolve) => {
      setDialogState({
        isOpen: true,
        promotingColor: color,
        pendingResolve: resolve,
      });
    });
  }, []);

  const handlePromotionSelect = useCallback((pieceType: PieceType) => {
    if (
      pieceType !== PieceType.Queen &&
      pieceType !== PieceType.Rook &&
      pieceType !== PieceType.Bishop &&
      pieceType !== PieceType.Knight
    ) {
      throw new Error(
        `usePromotionDialog.handlePromotionSelect: invalid promotion piece type "${String(pieceType)}"`
      );
    }

    setDialogState((prev) => {
      if (!prev.isOpen) {
        return prev;
      }
      const resolve = prev.pendingResolve;
      if (resolve === null) {
        return { isOpen: false, promotingColor: null, pendingResolve: null };
      }
      // Schedule resolve outside of setState to avoid React batch issues
      setTimeout(() => {
        resolve(pieceType);
      }, 0);
      return { isOpen: false, promotingColor: null, pendingResolve: null };
    });
  }, []);

  return {
    dialogState,
    requestPromotion,
    handlePromotionSelect,
  };
}

// ─── Default export ───────────────────────────────────────────────────────────

export default PromotionDialog;