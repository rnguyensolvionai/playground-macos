// bloom-deps:

export function setupStyles(): void {
  const style = document.createElement('style');
  style.textContent = `
    *, *::before, *::after {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #e2e4e6;
    }

    #root, .app-root {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #e2e4e6;
    }

    .kanban-board {
      display: flex;
      flex-direction: row;
      gap: 16px;
      padding: 24px;
      overflow-x: auto;
      min-height: 100vh;
      align-items: flex-start;
    }

    .kanban-column {
      display: flex;
      flex-direction: column;
      min-width: 280px;
      max-width: 320px;
      background: #f4f5f7;
      border-radius: 8px;
      padding: 12px;
      flex-shrink: 0;
    }

    .kanban-column-header {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      gap: 8px;
    }

    .kanban-column-header .column-title {
      font-weight: 600;
      font-size: 14px;
      color: #172b4d;
      flex: 1;
    }

    .kanban-column-header .column-count {
      background: #dfe1e6;
      border-radius: 12px;
      padding: 2px 8px;
      font-size: 12px;
      color: #5e6c84;
      font-weight: 600;
    }

    .kanban-card {
      background: white;
      border-radius: 6px;
      padding: 12px;
      margin-bottom: 8px;
      cursor: grab;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.08);
      transition: box-shadow 0.2s ease, transform 0.1s ease;
      user-select: none;
    }

    .kanban-card:hover {
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15), 0 2px 4px rgba(0, 0, 0, 0.1);
    }

    .kanban-card:active {
      cursor: grabbing;
    }

    .kanban-card.dragging {
      opacity: 0.4;
      cursor: grabbing;
    }

    .kanban-card.hidden {
      display: none;
    }

    .kanban-card-placeholder {
      border: 2px dashed #4a90d9;
      background: rgba(74,144,217,0.1);
      border-radius: 6px;
      margin-bottom: 8px;
      min-height: 60px;
      pointer-events: none;
    }

    .priority-tag {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
      color: white;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 6px;
    }

    .priority-low {
      background: #61bd4f;
    }

    .priority-medium {
      background: #f5a623;
    }

    .priority-high {
      background: #eb5a46;
    }

    .assignee-circle {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #4a90d9;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 600;
      flex-shrink: 0;
    }

    .due-date {
      font-size: 12px;
      color: #5e6c84;
    }

    .due-date.overdue {
      color: #eb5a46;
      font-weight: 600;
    }

    .empty-column-message {
      color: #999;
      text-align: center;
      padding: 16px;
      font-size: 13px;
      font-style: italic;
    }

    .detail-panel-overlay {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .detail-panel {
      position: fixed;
      top: 0;
      right: 0;
      width: 400px;
      max-width: 100%;
      height: 100vh;
      background: white;
      box-shadow: -4px 0 24px rgba(0, 0, 0, 0.15);
      z-index: 101;
      overflow-y: auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .detail-panel h2 {
      margin: 0 0 8px 0;
      font-size: 18px;
      color: #172b4d;
    }

    .detail-panel label {
      display: block;
      font-size: 12px;
      font-weight: 600;
      color: #5e6c84;
      margin-bottom: 4px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .detail-panel input,
    .detail-panel textarea,
    .detail-panel select {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid #dfe1e6;
      border-radius: 4px;
      font-size: 14px;
      font-family: inherit;
      color: #172b4d;
      background: #fafbfc;
      transition: border-color 0.2s;
    }

    .detail-panel input:focus,
    .detail-panel textarea:focus,
    .detail-panel select:focus {
      outline: none;
      border-color: #4a90d9;
      background: white;
    }

    .detail-panel textarea {
      resize: vertical;
      min-height: 80px;
    }

    .search-filter-bar {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 12px;
      padding: 12px 24px;
      background: white;
      border-bottom: 1px solid #dfe1e6;
      flex-wrap: wrap;
    }

    .search-filter-bar input[type="text"],
    .search-filter-bar input[type="search"] {
      padding: 8px 12px;
      border: 1px solid #dfe1e6;
      border-radius: 4px;
      font-size: 14px;
      font-family: inherit;
      min-width: 200px;
      background: #fafbfc;
    }

    .search-filter-bar input:focus {
      outline: none;
      border-color: #4a90d9;
      background: white;
    }

    .search-filter-bar select {
      padding: 8px 12px;
      border: 1px solid #dfe1e6;
      border-radius: 4px;
      font-size: 14px;
      font-family: inherit;
      background: #fafbfc;
      cursor: pointer;
    }

    .delete-btn {
      background: #eb5a46;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 6px 12px;
      font-size: 13px;
      font-family: inherit;
      cursor: pointer;
      font-weight: 500;
      transition: background 0.2s, opacity 0.2s;
    }

    .delete-btn:hover:not(:disabled) {
      background: #c9372c;
    }

    .delete-btn:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    .add-btn {
      background: #4a90d9;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 8px 16px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      font-weight: 500;
      transition: background 0.2s;
    }

    .add-btn:hover {
      background: #357abd;
    }

    .add-btn:active {
      background: #2a6099;
    }

    .column-add-btn {
      background: transparent;
      color: #5e6c84;
      border: 1px dashed #c1c7d0;
      border-radius: 4px;
      padding: 6px 12px;
      font-size: 13px;
      font-family: inherit;
      cursor: pointer;
      font-weight: 500;
      width: 100%;
      margin-top: 8px;
      transition: background 0.2s, color 0.2s, border-color 0.2s;
    }

    .column-add-btn:hover {
      background: #dfe1e6;
      color: #172b4d;
      border-color: #97a0af;
    }

    .confirm-dialog {
      background: white;
      border-radius: 8px;
      padding: 24px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
      z-index: 200;
      max-width: 400px;
      width: 90%;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .confirm-dialog h3 {
      margin: 0;
      font-size: 16px;
      color: #172b4d;
    }

    .confirm-dialog p {
      margin: 0;
      font-size: 14px;
      color: #5e6c84;
    }

    .confirm-dialog .confirm-dialog-actions {
      display: flex;
      flex-direction: row;
      gap: 8px;
      justify-content: flex-end;
    }

    .confirm-dialog .confirm-btn {
      background: #eb5a46;
      color: white;
      border: none;
      border-radius: 4px;
      padding: 8px 16px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      font-weight: 500;
    }

    .confirm-dialog .confirm-btn:hover {
      background: #c9372c;
    }

    .confirm-dialog .cancel-btn {
      background: #dfe1e6;
      color: #172b4d;
      border: none;
      border-radius: 4px;
      padding: 8px 16px;
      font-size: 14px;
      font-family: inherit;
      cursor: pointer;
      font-weight: 500;
    }

    .confirm-dialog .cancel-btn:hover {
      background: #c1c7d0;
    }

    .card-footer {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      margin-top: 8px;
    }

    .card-title {
      font-size: 14px;
      font-weight: 500;
      color: #172b4d;
      margin: 0 0 6px 0;
      word-break: break-word;
    }

    .column-add-form {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 8px;
    }

    .column-add-form input {
      padding: 8px 10px;
      border: 1px solid #dfe1e6;
      border-radius: 4px;
      font-size: 14px;
      font-family: inherit;
      background: white;
    }

    .column-add-form input:focus {
      outline: none;
      border-color: #4a90d9;
    }
  `;
  document.head.appendChild(style);
}