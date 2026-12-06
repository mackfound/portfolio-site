// A <script> whose type is a data block (JSON-LD, plain JSON) never executes,
// so it isn't JavaScript for budgets or the no-JS rule (projectplan.md §2, §8).
export function isDataScript(attrs) {
  const type = attrs.match(/\stype=["']?([^"'\s>]+)/i)?.[1]?.toLowerCase();
  return type === "application/ld+json" || type === "application/json";
}
