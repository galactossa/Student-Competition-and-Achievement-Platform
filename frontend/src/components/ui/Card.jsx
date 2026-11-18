export default function Card({ children, className = '', ...props }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-md ${className}`} {...props}>
      {children}
    </section>
  );
}
