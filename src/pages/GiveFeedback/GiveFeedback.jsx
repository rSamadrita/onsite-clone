import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addFeedback, deleteFeedback } from "../../redux/slices/workspaceSlice";
import { displayDate } from "../../utils/domain.mjs";
import { downloadCsv } from "../../utils/download";
export default function GiveFeedback() {
  const dispatch = useDispatch();
  const feedback = useSelector((state) => state.workspace.feedback);
  const [category, setCategory] = useState("Feature request");
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    if (!(await dispatch(addFeedback({ category, text: text.trim() })))) return;
    setText("");
    setSaved(true);
  };
  return (
    <div className="ws-page">
      <h1>Feedback</h1>
      <p className="ws-muted">
        Save private feedback to your account and export it to share with a
        developer.
      </p>
      <section className="ws-panel">
        <form className="ws-form" onSubmit={save}>
          <label>
            Feedback category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {["Feature request", "Bug report", "Usability", "Other"].map(
                (item) => (
                  <option key={item}>{item}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Feedback
            <textarea
              rows={5}
              required
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setSaved(false);
              }}
            />
          </label>
          <button className="ws-button" type="submit">
            Save feedback
          </button>
          {saved && (
            <p role="status" className="ws-notice">
              Feedback saved.
            </p>
          )}
        </form>
      </section>
      <section className="ws-panel">
        <div className="ws-heading">
          <h2>Saved feedback</h2>
          <button
            disabled={!feedback.length}
            className="ws-button ws-button--secondary"
            onClick={() =>
              downloadCsv("feedback.csv", [
                ["Date", "Category", "Feedback"],
                ...feedback.map((item) => [
                  item.date,
                  item.category,
                  item.text,
                ]),
              ])
            }
          >
            Export CSV
          </button>
        </div>
        {feedback.length ? (
          feedback.map((item) => (
            <article className="ws-record" key={item.id}>
              <strong>{item.category}</strong>
              <span className="ws-muted">{displayDate(item.date)}</span>
              <p>{item.text}</p>
              <button
                className="ws-button ws-button--danger"
                onClick={() => dispatch(deleteFeedback(item.id))}
              >
                Remove
              </button>
            </article>
          ))
        ) : (
          <p className="ws-empty">No feedback recorded.</p>
        )}
      </section>
    </div>
  );
}
