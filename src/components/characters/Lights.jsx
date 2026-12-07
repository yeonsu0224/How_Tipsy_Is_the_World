import { publicUrl } from "../../lib/publicUrl.js";
import { SceneLayer } from "../scene/SceneLayer.jsx";

// macOS가 `자산 9.svg`를 자모 분리(NFD) 파일명으로 저장한다.
const lightSrc = publicUrl(
  "/SVG/" + encodeURIComponent("\u110c\u1161\u1109\u1161\u11ab 9.svg"),
);

export function Lights({ className }) {
  return <SceneLayer className={className} src={lightSrc} />;
}
