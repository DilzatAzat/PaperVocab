export function BrandMark({ small = false }: { small?: boolean }) {
  return <img className={`brand-mark ${small ? "small" : ""}`} src="/brand-mark.png" alt="" aria-hidden="true" />;
}
