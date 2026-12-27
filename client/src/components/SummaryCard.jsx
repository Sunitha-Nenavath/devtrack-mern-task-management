function SummaryCard({ title, value, subtitle, tone = "default", icon, onClick }) {
  const interactive = typeof onClick === "function";
  const Tag = interactive ? "button" : "div";

  return (
    <Tag
      type={interactive ? "button" : undefined}
      className={`summary-card summary-card-${tone} ${interactive ? "summary-card-interactive" : ""}`}
      onClick={onClick}
    >
      <div className="summary-card-top">
        <span className="summary-card-title">{title}</span>
        <span className="summary-card-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="summary-card-value">{value}</div>
      {subtitle && <div className="summary-card-subtitle">{subtitle}</div>}
    </Tag>
  );
}

export default SummaryCard;
