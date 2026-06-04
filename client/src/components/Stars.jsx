export default function Stars({ value = 5, size = 16, onChange }) {
  const v = Math.max(0, Math.min(5, value));
  return (
    <span className="stars" style={{ fontSize: size }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          onClick={onChange ? () => onChange(n) : undefined}
          style={{ cursor: onChange ? "pointer" : "default" }}
          className={n <= v ? "" : "empty"}
        >
          ★
        </span>
      ))}
    </span>
  );
}
