"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SYLLABUS, SubjectKey } from "../data/syllabus";
import { NeetQuestion, loadChapterMock } from "../data/questionBank";

const PASSCODE = "malkinhuyaar";
const MOCKS_PER_CHAPTER = 25;

type Screen = "dashboard" | "chapters" | "mocks" | "test";

interface AttemptRecord {
  score: number;
  totalMarks: number;
  correct: number;
  wrong: number;
  skipped: number;
  secondsTaken: number;
  accuracy: number;
}

function BrandMark() {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg viewBox="0 0 64 48" className="h-9 w-11 fill-[#3b0724]" aria-hidden="true">
        <circle cx="18" cy="10" r="4.5" />
        <path d="M18 15c-4 0-7 3-8 8l-3 11h5l2-8 2 14h4l-1-13 4 13h4l-2-15 5 5 2-3-9-8c-1-3-3-5-6-5z" />
        <circle cx="44" cy="17" r="4" />
        <path d="M44 22c-3 0-6 2-7 6l-5 14h5l4-10 3 10h5l-3-12 5-8-4-2-2 5-2-5z" />
      </svg>
      <span className="text-lg font-extrabold tracking-tight text-pink-600">
        malkinmockportal 🎀
      </span>
    </div>
  );
}

export default function Page() {
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [authError, setAuthError] = useState("");

  const [screen, setScreen] = useState<Screen>("dashboard");
  const [subject, setSubject] = useState<SubjectKey>("biology");
  const [chapter, setChapter] = useState<string>("");
  const [testNumber, setTestNumber] = useState<number>(1);

  const [questions, setQuestions] = useState<NeetQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [reviewMarks, setReviewMarks] = useState<Record<number, boolean>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [seenIds, setSeenIds] = useState<string[]>([]);
  const [bestScores, setBestScores] = useState<Record<string, AttemptRecord>>({});

  const [secondsLeft, setSecondsLeft] = useState(600);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showScoreModal, setShowScoreModal] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(true);

  useEffect(() => {
    try {
      if (localStorage.getItem("malkin_auth_v1") === "ok") setUnlocked(true);
      setSeenIds(JSON.parse(localStorage.getItem("malkin_seen_v1") || "[]"));
      setFlaggedIds(JSON.parse(localStorage.getItem("malkin_flags_v1") || "[]"));
      setBestScores(JSON.parse(localStorage.getItem("malkin_scores_v1") || "{}"));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (screen !== "test" || submitted) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((e) => e + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          finishTest();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, submitted]);

  const seenSet = useMemo(() => new Set(seenIds), [seenIds]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passInput === PASSCODE) {
      localStorage.setItem("malkin_auth_v1", "ok");
      setUnlocked(true);
      setAuthError("");
    } else {
      setAuthError("Wrong passcode, Malkin ji.");
    }
  };

  const openChapterMocks = async (subj: SubjectKey, chap: string, num: number) => {
    setSubject(subj);
    setChapter(chap);
    setTestNumber(num);
    const qs = await loadChapterMock(subj, chap, num, seenSet, 10);
    setQuestions(qs);
    setAnswers({});
    setReviewMarks({});
    setSubmitted(false);
    setConfirmSubmit(false);
    setShowScoreModal(false);
    setSecondsLeft(qs.length * 60);
    setElapsedSeconds(0);
    setScreen("test");
  };

  const summary = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    questions.forEach((q, i) => {
      const picked = answers[i];
      if (picked === undefined) skipped += 1;
      else if (picked === q.correctIndex) correct += 1;
      else wrong += 1;
    });
    const totalMarks = questions.length * 4;
    const score = correct * 4 - wrong;
    const attempted = correct + wrong;
    const accuracy = attempted === 0 ? null : Math.round((correct / attempted) * 100);
    return { correct, wrong, skipped, totalMarks, score, attempted, accuracy };
  }, [questions, answers]);

  const finishTest = () => {
    setConfirmSubmit(false);
    setSubmitted(true);
    setShowScoreModal(true);

    const nextSeen = Array.from(new Set([...seenIds, ...questions.map((q) => q.id)]));
    setSeenIds(nextSeen);
    localStorage.setItem("malkin_seen_v1", JSON.stringify(nextSeen));

    const key = `${subject}:${chapter}:test-${testNumber}`;
    const record: AttemptRecord = {
      score: summary.score,
      totalMarks: summary.totalMarks,
      correct: summary.correct,
      wrong: summary.wrong,
      skipped: summary.skipped,
      secondsTaken: elapsedSeconds,
      accuracy: summary.accuracy ?? 0,
    };
    const nextScores = { ...bestScores, [key]: record };
    setBestScores(nextScores);
    localStorage.setItem("malkin_scores_v1", JSON.stringify(nextScores));
  };

  const toggleFlag = (qId: string) => {
    const next = flaggedIds.includes(qId)
      ? flaggedIds.filter((x) => x !== qId)
      : [...flaggedIds, qId];
    setFlaggedIds(next);
    localStorage.setItem("malkin_flags_v1", JSON.stringify(next));
  };

  if (!unlocked) {
    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md rounded-3xl border border-pink-200 bg-white p-8 shadow-sm"
        >
          <div className="mb-4 flex justify-center">
            <BrandMark />
          </div>
          <h1 className="text-center text-2xl font-bold text-[#3b0724]">
            Welcome back, Malkin ji! 🎀
          </h1>
          <p className="mt-1 text-center text-sm text-pink-700/80">
            100% FREE chapter-wise NEET-UG mocks
          </p>
          <input
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Enter passcode"
            className="mt-6 w-full rounded-xl border border-pink-200 bg-pink-50/40 px-4 py-3 text-sm outline-none focus:border-pink-500"
          />
          {authError && <p className="mt-2 text-xs text-rose-600">{authError}</p>}
          <button
            type="submit"
            className="mt-4 w-full rounded-xl bg-pink-600 py-3 text-sm font-semibold text-white hover:bg-pink-700"
          >
            Enter Portal
          </button>
        </form>
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-28">
      <header className="sticky top-0 z-30 border-b border-pink-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <button onClick={() => setScreen("dashboard")} className="text-left">
            <BrandMark />
          </button>
          <div className="flex items-center gap-3 text-xs font-medium text-pink-800">
            <span>Seen: {seenIds.length}</span>
            <span>Flagged: {flaggedIds.length}</span>
            <button
              onClick={() => setScreen("dashboard")}
              className="rounded-lg border border-pink-200 px-3 py-1.5 hover:bg-pink-50"
            >
              Subjects
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6">
        {screen === "dashboard" && (
          <section>
            <div className="mb-6 rounded-3xl border border-pink-200 bg-white p-6">
              <h1 className="text-2xl font-extrabold text-[#3b0724]">
                Welcome back, Malkin ji! 🎀
              </h1>
              <p className="mt-1 text-sm text-pink-700">
                Pick a subject for 100% FREE chapter-wise NEET-UG mocks ({MOCKS_PER_CHAPTER} tests per topic).
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {(Object.keys(SYLLABUS) as SubjectKey[]).map((key) => {
                const item = SYLLABUS[key];
                return (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-3xl border border-pink-200 bg-white p-6 shadow-sm"
                  >
                    <div>
                      <span className="rounded-full bg-pink-100 px-2.5 py-0.5 text-[11px] font-bold text-pink-700">
                        FREE
                      </span>
                      <h2 className="mt-3 text-xl font-bold text-[#3b0724]">
                        {item.label} Chapter Wise Tests
                      </h2>
                      <p className="mt-1 text-sm text-pink-700/80">
                        {item.chapters.length} chapters · {item.chapters.length * MOCKS_PER_CHAPTER} mock tests
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setSubject(key);
                        setScreen("chapters");
                      }}
                      className="mt-6 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-pink-700"
                    >
                      Explore Tests
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {screen === "chapters" && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h1 className="text-xl font-bold text-[#3b0724]">
                {SYLLABUS[subject].label} Chapters
              </h1>
              <button
                onClick={() => setScreen("dashboard")}
                className="text-sm font-semibold text-pink-600 hover:underline"
              >
                ← Back
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SYLLABUS[subject].chapters.map((chap, idx) => (
                <button
                  key={chap}
                  onClick={() => {
                    setChapter(chap);
                    setScreen("mocks");
                  }}
                  className="rounded-2xl border border-pink-200 bg-white p-4 text-left hover:border-pink-400"
                >
                  <div className="text-xs font-bold text-pink-500">Chapter {idx + 1}</div>
                  <div className="mt-1 font-semibold text-[#3b0724]">{chap}</div>
                  <div className="mt-2 text-xs text-pink-700/80">
                    {MOCKS_PER_CHAPTER} Free Mocks
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {screen === "mocks" && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-pink-500">
                  {SYLLABUS[subject].label}
                </div>
                <h1 className="text-xl font-bold text-[#3b0724]">{chapter}</h1>
              </div>
              <button
                onClick={() => setScreen("chapters")}
                className="text-sm font-semibold text-pink-600 hover:underline"
              >
                ← Chapters
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {Array.from({ length: MOCKS_PER_CHAPTER }, (_, i) => i + 1).map((num) => {
                const prev = bestScores[`${subject}:${chapter}:test-${num}`];
                return (
                  <button
                    key={num}
                    onClick={() => openChapterMocks(subject, chapter, num)}
                    className="rounded-2xl border border-pink-200 bg-white p-4 text-left hover:border-pink-500"
                  >
                    <div className="font-bold text-[#3b0724]">Test-{num}</div>
                    <div className="mt-1 text-xs text-pink-700">
                      {prev ? `Best: ${prev.score}/${prev.totalMarks}` : "Not attempted"}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {screen === "test" && (
          <section className="space-y-4">
            <div className="rounded-3xl border border-pink-200 bg-white p-5 text-center">
              <h1 className="text-xl font-extrabold text-pink-700">
                {chapter} Test-{testNumber}
              </h1>
              <p className="mt-1 text-xs text-[#3b0724]">
                Questions: {questions.length} · Correct: +4 · Wrong: -1
              </p>
              <div className="mt-3 inline-block rounded-full bg-pink-600 px-5 py-1.5 font-mono text-sm font-bold text-white">
                {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                {String(secondsLeft % 60).padStart(2, "0")}
              </div>
            </div>

            {submitted && (
              <div className="rounded-3xl border border-pink-200 bg-white p-5">
                <h2 className="text-center text-lg font-bold text-[#3b0724]">
                  Performance Summary · Score: {summary.score} / {summary.totalMarks}
                </h2>
                <table className="mt-3 w-full border-collapse text-sm">
                  <tbody>
                    <tr className="border-t border-pink-100">
                      <td className="py-2 font-medium">Total Attempts</td>
                      <td className="py-2 text-right">{summary.attempted} / {questions.length}</td>
                    </tr>
                    <tr className="border-t border-pink-100">
                      <td className="py-2 font-medium">Correct</td>
                      <td className="py-2 text-right">{summary.correct}</td>
                    </tr>
                    <tr className="border-t border-pink-100">
                      <td className="py-2 font-medium">Wrong</td>
                      <td className="py-2 text-right">{summary.wrong}</td>
                    </tr>
                    <tr className="border-t border-pink-100">
                      <td className="py-2 font-medium">Skipped</td>
                      <td className="py-2 text-right">{summary.skipped}</td>
                    </tr>
                    <tr className="border-t border-pink-100">
                      <td className="py-2 font-medium">Accuracy</td>
                      <td className="py-2 text-right">
                        {summary.accuracy === null ? "—" : `${summary.accuracy}%`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {questions.map((q, idx) => {
              const chosen = answers[idx];
              const isSeen = seenSet.has(q.id);
              return (
                <div
                  key={q.id}
                  id={`q-${idx}`}
                  className="rounded-3xl border border-pink-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#3b0724]">
                      {idx + 1}. {q.stem}
                    </p>
                    <span className="shrink-0 rounded-full bg-pink-50 px-2.5 py-0.5 text-[11px] font-semibold text-pink-700">
                      {isSeen ? "Seen before" : "New"}
                    </span>
                  </div>

                  {q.assertion && q.reason && (
                    <div className="mt-3 rounded-xl bg-pink-50/70 p-3 text-sm">
                      <p><strong>Assertion (A):</strong> {q.assertion}</p>
                      <p className="mt-1"><strong>Reason (R):</strong> {q.reason}</p>
                    </div>
                  )}

                  {q.statements && (
                    <div className="mt-3 rounded-xl bg-pink-50/70 p-3 text-sm">
                      <p>{q.statements[0]}</p>
                      <p className="mt-1">{q.statements[1]}</p>
                    </div>
                  )}

                  {q.matchRows && (
                    <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-pink-50/70 p-3 text-sm">
                      {q.matchRows.map((row, rIdx) => (
                        <React.Fragment key={rIdx}>
                          <div>{row.left}</div>
                          <div>{row.right}</div>
                        </React.Fragment>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const selected = chosen === oIdx;
                      return (
                        <button
                          key={oIdx}
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [idx]: oIdx }))}
                          className={`rounded-xl border px-3.5 py-2.5 text-left text-sm ${
                            selected
                              ? "border-pink-600 bg-pink-100 font-semibold text-pink-900"
                              : "border-pink-200 hover:bg-pink-50"
                          }`}
                        >
                          ({oIdx + 1}) {opt}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      disabled={submitted}
                      onClick={() =>
                        setAnswers((prev) => {
                          const copy = { ...prev };
                          delete copy[idx];
                          return copy;
                        })
                      }
                      className="rounded-lg border border-pink-200 px-3 py-1.5 text-xs font-medium hover:bg-pink-50"
                    >
                      Clear Response
                    </button>
                    <button
                      onClick={() =>
                        setReviewMarks((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="rounded-lg border border-pink-300 px-3 py-1.5 text-xs font-medium text-pink-700 hover:bg-pink-50"
                    >
                      {reviewMarks[idx] ? "Marked for Review ✓" : "Review Later"}
                    </button>
                    <button
                      onClick={() => toggleFlag(q.id)}
                      className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      {flaggedIds.includes(q.id) ? "Flagged" : "Flag Question"}
                    </button>
                  </div>

                  {submitted && (
                    <div className="mt-4 rounded-2xl border border-pink-200 bg-pink-50 p-3.5 text-sm">
                      <div className="font-bold text-pink-800">
                        Correct ans: Option ({q.correctIndex + 1})
                      </div>
                      <p className="mt-1 text-[#3b0724]">
                        <strong>Explanation:-</strong> {q.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        )}
      </main>

      {screen === "test" && (
        <aside className="fixed bottom-4 right-4 z-40 w-60 rounded-2xl border border-pink-200 bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between text-xs font-bold text-pink-800">
            <span>Palette</span>
            <button onClick={() => setPaletteOpen((p) => !p)}>
              {paletteOpen ? "−" : "+"}
            </button>
          </div>
          {paletteOpen && (
            <>
              <div className="grid grid-cols-5 gap-1.5">
                {questions.map((_, idx) => {
                  const isAns = answers[idx] !== undefined;
                  const isRev = Boolean(reviewMarks[idx]);
                  return (
                    <a
                      key={idx}
                      href={`#q-${idx}`}
                      className={`rounded-md py-1 text-center text-xs font-bold ${
                        isRev
                          ? "bg-purple-500 text-white"
                          : isAns
                            ? "bg-pink-600 text-white"
                            : "bg-pink-50 text-[#3b0724]"
                      }`}
                    >
                      {idx + 1}
                    </a>
                  );
                })}
              </div>
              {!submitted && (
                <button
                  onClick={() => setConfirmSubmit(true)}
                  className="mt-3 w-full rounded-xl bg-pink-600 py-2 text-xs font-bold text-white hover:bg-pink-700"
                >
                  Submit
                </button>
              )}
            </>
          )}
        </aside>
      )}

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center">
            <h3 className="text-lg font-bold text-[#3b0724]">
              Are you sure you want to submit your answers?
            </h3>
            <div className="mt-5 flex justify-center gap-3">
              <button
                onClick={finishTest}
                className="rounded-xl bg-pink-600 px-5 py-2 text-sm font-semibold text-white"
              >
                Yes, Submit
              </button>
              <button
                onClick={() => setConfirmSubmit(false)}
                className="rounded-xl border border-pink-200 px-5 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {showScoreModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center">
            <div className="text-xl font-extrabold text-pink-600">malkinmockportal 🎀</div>
            <p className="mt-2 font-semibold text-[#3b0724]">
              Thank You, Malkin ji!
            </p>
            <p className="mt-1 text-3xl font-black text-[#3b0724]">
              {summary.score} / {summary.totalMarks}
            </p>
            <button
              onClick={() => setShowScoreModal(false)}
              className="mt-5 rounded-xl bg-pink-600 px-6 py-2 text-sm font-semibold text-white"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
