function LoadingSpinner({ label = "Loading tasks..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <p className="state-text">{label}</p>
    </div>
  );
}

export default LoadingSpinner;
