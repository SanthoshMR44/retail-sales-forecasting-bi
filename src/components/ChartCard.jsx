export default function ChartCard({ title, subtitle, action, children, className = '' }) {
  return (
    <section className={`card card-padded ${className}`}>
      <div className="card-header">
        <div>
          <h2 className="card-title">{title}</h2>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </section>
  );
}
