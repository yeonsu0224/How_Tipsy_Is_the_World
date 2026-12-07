/** GitHub Pages에서는 base가 /저장소이름/ 이라, public 파일 경로 앞에 붙인다. */
export function publicUrl(path) {
  const base = import.meta.env.BASE_URL || "/";
  const relative = String(path).replace(/^\//, "");
  return `${base}${relative}`;
}
