// bloom-deps: react@^18

import React, { useState, useEffect, useCallback } from "react";

const SUBJECTS = ["English", "Math", "History"] as const;
type Subject = typeof SUBJECTS[number];

const LOCAL_STORAGE_KEY = "gradeTracker";

interface GradeEntry {
  id: string;
  assignmentName: string;
  score: number;
  dateAdded: string;
}

type GradeData = Record<Subject, GradeEntry[]>;

function getInitialData(): GradeData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw !== null && raw !== undefined) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const result: GradeData = { English: [], Math: [], History: [] };
        for (const subject of SUBJECTS) {
          if (Array.isArray(parsed[subject])) {
            result[subject] = parsed[subject];
          }
        }
        return result;
      }
    }
  } catch {
    // fall through to default
  }
  return { English: [], Math: [], History: [] };
}

function computeAverage(entries: GradeEntry[]): string {
  if (entries.length === 0) {
    return "—";
  }
  const sum = entries.reduce((acc, entry) => acc + entry.score, 0);
  const avg = sum / entries.length;
  return avg.toFixed(1);
}

function saveToLocalStorage(data: GradeData): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage might be unavailable; silently continue
  }
}

const GradeTracker: React.FC = () => {
  const [gradeData, setGradeData] = useState<GradeData>(getInitialData);

  const [selectedSubject, setSelectedSubject] = useState<Subject>("English");
  const [assignmentName, setAssignmentName] = useState<string>("");
  const [score, setScore] = useState<string>("");
  const [formError, setFormError] = useState<string>("");

  const persistData = useCallback((data: GradeData) => {
    setGradeData(data);
    saveToLocalStorage(data);
  }, []);

  const handleDelete = useCallback(
    (subject: Subject, entryId: string) => {
      if (typeof entryId !== "string" || entryId.trim() === "") {
        return;
      }
      const updated: GradeData = {
        ...gradeData,
        [subject]: gradeData[subject].filter((e) => e.id !== entryId),
      };
      persistData(updated);
    },
    [gradeData, persistData]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setFormError("");

      const trimmedName = assignmentName.trim();
      if (trimmedName === "") {
        setFormError("Assignment name is required.");
        return;
      }

      const scoreValue = Number(score);
      if (score === "" || isNaN(scoreValue)) {
        setFormError("Score must be a number.");
        return;
      }
      if (scoreValue < 0 || scoreValue > 100) {
        setFormError("Score must be between 0 and 100 inclusive.");
        return;
      }

      const newEntry: GradeEntry = {
        id: crypto.randomUUID(),
        assignmentName: trimmedName,
        score: scoreValue,
        dateAdded: new Date().toISOString(),
      };

      const updated: GradeData = {
        ...gradeData,
        [selectedSubject]: [...gradeData[selectedSubject], newEntry],
      };
      persistData(updated);

      setAssignmentName("");
      setScore("");
    },
    [assignmentName, score, selectedSubject, gradeData, persistData]
  );

  return (
    <div style={{ padding: "1.5rem", fontFamily: "sans-serif", maxWidth: 800 }}>
      <h1>Grade Tracker</h1>

      {SUBJECTS.map((subject) => {
        const entries = gradeData[subject];
        const average = computeAverage(entries);

        return (
          <section
            key={subject}
            style={{
              marginBottom: "2rem",
              border: "1px solid #ccc",
              borderRadius: 6,
              padding: "1rem",
            }}
            data-testid={`subject-section-${subject}`}
          >
            <h2>{subject}</h2>
            <p>
              <strong>Average Score: </strong>
              <span data-testid={`average-${subject}`}>{average}</span>
            </p>
            <table
              style={{ width: "100%", borderCollapse: "collapse" }}
              data-testid={`table-${subject}`}
            >
              <thead>
                <tr>
                  <th style={thStyle}>Assignment Name</th>
                  <th style={thStyle}>Score</th>
                  <th style={thStyle}>Date Added</th>
                  <th style={thStyle}>Action</th>
                </tr>
              </thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      style={{ textAlign: "center", padding: "0.5rem", color: "#888" }}
                    >
                      No entries yet.
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => (
                    <tr key={entry.id} data-testid={`row-${entry.id}`}>
                      <td style={tdStyle}>{entry.assignmentName}</td>
                      <td style={tdStyle}>{entry.score}</td>
                      <td style={tdStyle}>{entry.dateAdded}</td>
                      <td style={tdStyle}>
                        <button
                          onClick={() => handleDelete(subject, entry.id)}
                          data-testid={`delete-${entry.id}`}
                          style={{
                            background: "#e74c3c",
                            color: "white",
                            border: "none",
                            borderRadius: 4,
                            padding: "0.25rem 0.5rem",
                            cursor: "pointer",
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </section>
        );
      })}

      <section
        style={{
          border: "1px solid #ccc",
          borderRadius: 6,
          padding: "1rem",
        }}
        data-testid="add-grade-form-section"
      >
        <h2>Add Grade</h2>
        {formError !== "" && (
          <p style={{ color: "#e74c3c" }} data-testid="form-error">
            {formError}
          </p>
        )}
        <form onSubmit={handleSubmit} data-testid="add-grade-form">
          <div style={{ marginBottom: "0.75rem" }}>
            <label htmlFor="subject-select" style={{ marginRight: "0.5rem" }}>
              Subject:
            </label>
            <select
              id="subject-select"
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value as Subject)}
              data-testid="subject-select"
            >
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label htmlFor="assignment-name" style={{ marginRight: "0.5rem" }}>
              Assignment Name:
            </label>
            <input
              id="assignment-name"
              type="text"
              value={assignmentName}
              onChange={(e) => setAssignmentName(e.target.value)}
              placeholder="Enter assignment name"
              data-testid="assignment-name-input"
              style={{ padding: "0.25rem 0.5rem" }}
            />
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label htmlFor="score-input" style={{ marginRight: "0.5rem" }}>
              Score (0–100):
            </label>
            <input
              id="score-input"
              type="number"
              min={0}
              max={100}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder="0–100"
              data-testid="score-input"
              style={{ padding: "0.25rem 0.5rem", width: 80 }}
            />
          </div>

          <button
            type="submit"
            data-testid="submit-button"
            style={{
              background: "#2ecc71",
              color: "white",
              border: "none",
              borderRadius: 4,
              padding: "0.5rem 1rem",
              cursor: "pointer",
            }}
          >
            Submit
          </button>
        </form>
      </section>
    </div>
  );
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  borderBottom: "2px solid #ccc",
  padding: "0.4rem 0.5rem",
  background: "#f5f5f5",
};

const tdStyle: React.CSSProperties = {
  padding: "0.4rem 0.5rem",
  borderBottom: "1px solid #eee",
};

export default GradeTracker;